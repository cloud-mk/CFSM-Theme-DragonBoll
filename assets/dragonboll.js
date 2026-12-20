'use strict';
const $ = (s) => document.querySelector(s),
  app = $('#app'),
  tip = $('#tip'),
  prefs = $('#settings');
const pic = (code) => (code ? '<img alt="" class="flag" src="/flags/' + code + '.svg">' : '');
document.addEventListener(
  'error',
  (e) => {
    if (e.target.matches?.('.flag')) e.target.hidden = true;
  },
  true,
);
const nodes = feed.nodes,
  routes = feed.routes;
const fmt = (x) => Number(x.toFixed(2)),
  map = (a, f) => a.map(f).join(''),
  sum = (k) => nodes.reduce((n, a) => n + a[k], 0);
let group = '全部',
  query = '',
  sort = '默认排序',
  paused = false,
  tag = '',
  opened = new Set(),
  chosen = Object.create(null),
  tab = 0,
  hours = 1;
const config = { devices: machines.choices(), skin: '自动', all: true, connections: false, offline: false,
  annual: true, monthly: false, remaining: false, exchange: false, priceNote: false };
try {
  Object.assign(config, JSON.parse(localStorage.getItem('dragonboll-preview-1')));
} catch {}
config.devices = machines.choices(config.devices);
const btn = (action, title, active = false) =>
  `<button data-do="${action}" class="${active ? 'active' : ''}">${title}</button>`;
const options = (items, pick) =>
  map(items, (s, i) => `<option ${s === pick ? 'selected' : ''}>${s}</option>`);
const meter = (p) => `<div class="bar"><i style="width:${Math.min(100, p)}%"></i></div>`;
const display = (a, key, value) => `<span data-live="${key}" data-id="${a?.i ?? -1}">${value}</span>`;

// Assign modes before filtering or sorting. Each visible rack has its own clock.
const lampModes = new Map();
const activeLamps = new Map();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const jitter = (lo, hi) => lo + Math.random() * (hi - lo);

// Each pair holds [lit mask (upper 1, lower 2), duration in ms].
function lampSequence(mode) {
  const a = Math.random() < .5 ? 1 : 2, b = 3 - a, r = Math.random();
  const hold = () => jitter(2250, 4300), short = () => jitter(420, 860);
  const overlap = () => jitter(320, 570), quiet = () => jitter(1100, 2450);
  if (mode === 1) {
    if (r < .45) return [[a, hold()+650], [3, short()], [a, quiet()], [0, quiet()]];
    if (r < .82) return [[a, hold()], [0, quiet()], [a, short()], [3, quiet()]];
    return [[3, hold()], [b, hold()], [0, quiet()]];
  }
  if (mode === 2) {
    if (r < .47) return [[a, short()], [0, jitter(470,810)], [a, jitter(600,1050)], [3, hold()], [b, quiet()], [0, quiet()]];
    if (r < .8) return [[3, quiet()], [a, hold()], [3, short()], [0, quiet()]];
    return [[b, hold()+700], [0, quiet()], [3, short()], [0, quiet()]];
  }
  if (r < .5) return [[a, short()], [3, overlap()], [b, hold()+450], [0, quiet()]];
  if (r < .8) return [[a, hold()], [3, short()], [a, hold()], [0, quiet()]];
  return [[3, jitter(800,1550)], [0, quiet()], [b, hold()], [3, overlap()], [0, quiet()]];
}

function stopLamp(el) {
  clearTimeout(activeLamps.get(el)?.timer);
  activeLamps.delete(el);
  el.removeAttribute('data-lit');
}

function syncLamps() {
  const stopped = document.hidden || reducedMotion.matches;
  for (const [el, state] of activeLamps) {
    if (stopped || !el.isConnected || el.dataset.node !== state.id || lampModes.get(state.id) !== state.mode) stopLamp(el);
  }
  if (stopped) return;
  for (const el of app.querySelectorAll('.sticker[data-node]')) {
    if (activeLamps.has(el)) continue;
    const mode = lampModes.get(el.dataset.node);
    const state = { id: el.dataset.node, mode, queue: [], burst: performance.now() + jitter(5500, 14500) };
    activeLamps.set(el, state);
    function advance() {
      if (!el.isConnected) return stopLamp(el);
      if (!state.queue.length) {
        if (mode === 2 && performance.now() >= state.burst) {
          // Three brief upper-lamp pulses while the lower lamp stays on.
          for (let n = 0; n < 3; n++) state.queue.push([2, jitter(180,240)], [3, jitter(170,230)]);
          state.queue.push([2, jitter(2450,4100)]);
          state.burst = performance.now() + jitter(20000, 36000);
        } else state.queue = lampSequence(mode);
      }
      const [mask, ms] = state.queue.shift();
      el.dataset.lit = mask;
      state.timer = setTimeout(advance, ms);
    }
    el.dataset.lit = 1 + Math.floor(Math.random() * 3);
    state.timer = setTimeout(advance, jitter(450,3500));
  }
}
document.addEventListener('visibilitychange', syncLamps);
reducedMotion.addEventListener('change', syncLamps);

function sticker(a) {
  if (config.devices.length) return machines.slot(a, config.devices, a.position);
  const art = a.off ? '<use href="#rack-off"/>' :
    '<g transform="translate(-10 10) scale(.685)"><use href="#rack-on"/><g fill="#302d2c"><path class="lamp-a" d="M927 359Q927 349 938 348L1141 331Q1154 330 1154 342L1154 381Q1154 393 1143 394L940 410Q927 410 927 399Z"/><path class="lamp-b" d="M992 639Q992 627 1004 626L1193 608Q1206 607 1206 619L1206 654Q1206 666 1195 667L1005 686Q992 687 992 674Z"/></g></g>';
  return `<span class="sticker" role="img" aria-label="${a.off ? '离线' : '在线'}"${a.off ? '' : ' data-node="' + a.i + '"'}><svg viewBox="0 -40 1000 800" aria-hidden="true">${art}</svg></span>`;
}
function capacity(g) {
  return g > 0 && g < 1 ? Math.round(g * 1024) + 'M' : fmt(g) + 'G';
}
function metrics(a, detail) {
  const usage = (name, value, total) => {
    const p = total ? (value / total) * 100 : 0;
    return `<div class="usage"><div>${name} <b>${Math.round(p)}%</b></div>${meter(p)}<small>${capacity(value)}/${capacity(total)}</small></div>`;
  };
  if (detail) {
    const [one, five, fifteen] = a.load;
    const loadPercent = a.cores > 0 ? (one / a.cores) * 100 : 0;
    return `<div class="metrics">
   <div class="usage cpu ${a.cpu >= 90 ? 'alarm' : ''}"><div>CPU <b>${display(a, 'cpu', a.cpu + '%')}</b></div>${meter(a.cpu)}<small>${a.cores} 核</small></div>
   <div class="usage" title="1 分钟平均负载，满格对应 ${a.cores} 核"><div>负载 · 1 分钟 <b>${one.toFixed(2)}</b></div>${meter(loadPercent)}<small>5分 ${five.toFixed(2)} · 15分 ${fifteen.toFixed(2)}</small></div>
   ${usage('内存', a.ru, a.ram)}${usage('磁盘', a.du, a.disk)}
  </div>`;
  }
  return `<div class="metrics"><div class="cpu ${a.cpu >= 90 ? 'alarm' : ''}"><span>CPU ${a.cores}核</span><b>${display(a, 'cpu', a.cpu + '%')}</b></div>
 ${usage('内存', a.ru, a.ram)}${usage('磁盘', a.du, a.disk)}
 <div class="load" title="1 / 5 / 15 分钟负载"><span>负载</span><b>${a.load[0].toFixed(2)}</b><small>${a.load
   .slice(1)
   .map((x) => x.toFixed(2))
   .join('/')}</small></div></div>`;
}

function line(a, k) {
  const rows = feed.points(a, k),
    data = rows.map((r) => r.v);
  if (!rows.length) return '<span class="empty">暂无数据</span>';
  const min = Math.min(...data),
    diff = Math.max(...data) - min || 1;
  const y = (j) => +(21 - (17 * (data[j] - min)) / diff).toFixed(2);
  const range = rows.at(-1).ts - rows[0].ts;
  const x = (j) => (range ? Math.round((18000 * (rows[j].ts - rows[0].ts)) / range) / 100 : 90);
  let path = 'M' + x(0) + ' ' + y(0);
  for (let j = 1; j < data.length; j++) {
    let m = (x(j - 1) + x(j)) / 2;
    path += ` C${m} ${y(j - 1)} ${m} ${y(j)} ${x(j)} ${y(j)}`;
  }
  const end = data.length - 1;
  return `<svg tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="${end}" aria-valuenow="${end}" aria-label="${routes[k] || '历史'}曲线" class="wave" data-node="${a.i}" data-k="${k}" viewBox="0 0 180 24" preserveAspectRatio="none"><path d="${path}V24H0Z" fill="currentColor" opacity=".11"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke"/>${end ? '' : `<circle cx="90" cy="${y(0)}" r="2" fill="currentColor"/>`}<line visibility="hidden" y2="24" stroke="currentColor" vector-effect="non-scaling-stroke"/></svg>`;
}
function route(a, k, full) {
  const [v, l] = a.pings[k],
    name = routes[k],
    data = feed.points(a, k, true).slice(-12);
  const picker = full
    ? `<b title="${name}">${name}</b>`
    : `<select style="width:${Math.min(5, name.length + 0.3)}em" data-line="${a.i}" aria-label="切换线路">${map(a.channels, id => `<option value="${id}" ${id === k ? "selected" : ""}>${routes[id]}</option>`)}</select>`;
  const dots = map(
    data,
    ({ v }, j) => `<i class="${v >= 100 ? 'timeout' : v > 0 ? 'loss' : ''}" data-point="${j}"></i>`,
  );
  return `<div class="route">${picker}${line(a, k)}<b>${v == null ? '—' : v < 0 ? '超时' : Math.round(v) + ' ms'}</b><span class="dots" ${dots ? `tabindex="0" role="slider" aria-label="${name}丢包" aria-valuemin="0" aria-valuemax="${data.length - 1}" aria-valuenow="${data.length - 1}" data-node="${a.i}" data-k="${k}"` : ''}>${dots || '—'}</span><b>${l == null ? '—' : l + '%'}</b></div>`;
}
function inspectLoss(w, j) {
  hideTip();
  const a = nodes.find((n) => n.i === w.dataset.node),
    k = +w.dataset.k;
  const data = feed.points(a, k, true).slice(-12);
  j = Math.max(0, Math.min(data.length - 1, j));
  const point = w.children[j],
    r = point.getBoundingClientRect();
  point.classList.add('selected');
  tip.textContent = feed.clock({ last: data[j].ts }) + '　丢包 ' + data[j].v + '%';
  w.setAttribute('aria-valuenow', j);
  w.setAttribute('aria-valuetext', tip.textContent);
  tip.hidden = false;
  tip.style.left =
    Math.max(5, Math.min(innerWidth - tip.offsetWidth - 5, r.left + r.width / 2 - tip.offsetWidth / 2)) +
    'px';
  tip.style.top = (r.top < tip.offsetHeight + 10 ? r.bottom + 6 : r.top - tip.offsetHeight - 5) + 'px';
}
function priceNote(a) {
  if (!config.priceNote || a.price == null) return '';
  const [integer, fraction] = String(a.price).split('.');
  const amount = a.price === 0 ? '<strong>免费</strong>' :
    `<span class="amount"><i>${a.currency}</i>${integer}${fraction ? '<span>.' + fraction + '</span>' : ''}</span>
     <em>/${a.cycleLabel}</em>`;
  return `<div class="price-slot"><aside class="price-note" aria-label="${a.bill}" title="${a.bill}">
    <svg aria-hidden="true" viewBox="0 0 102 120">
      <use class="paper-variant paper-a" href="#paper-a" width="102" height="120"/><use class="paper-variant paper-b" href="#paper-b" width="102" height="120"/><use class="paper-variant paper-c" href="#paper-c" width="102" height="120"/>
      <use class="paper-variant paper-da" href="#paper-da" width="102" height="120"/><use class="paper-variant paper-db" href="#paper-db" width="102" height="120"/><use class="paper-variant paper-dc" href="#paper-dc" width="102" height="120"/>
    </svg>
    ${amount}
  </aside></div>`;
}

// Only measure new or changed prices, including once after the webfont loads.
const fitted = new WeakMap();
function fitPrices(force = false) {
  const amounts = [...app.querySelectorAll('.amount')].filter(el =>
    force || fitted.get(el) !== el.textContent);
  const widths = amounts.map(el => el.offsetWidth);
  amounts.forEach((el, i) => {
    el.style.transform = 'scaleX(' + Math.min(1, 84 / widths[i]) + ')';
    fitted.set(el, el.textContent);
  });
}
document.fonts?.addEventListener('loadingdone', () => fitPrices(true));

function card(a, detail = false) {
  const { i, name, ip, city, sys, cpu, cores, ru, ram, du, disk, su, sw, used, limit, conn, off, hot } = a;
  const p = limit ? (100 * used) / limit : 0,
    full = detail || config.all !== opened.has(i);
  return `<article class="${hot ? 'hot' : off ? 'off' : ''}" data-card="${i}">
 <div class="head"><div><h2><a href="#/server/${i}" title="${name}">${name}</a></h2><div class="sub">${pic(a.region) || ''} ${city} · ${sys} · ${ip.replace('IPv4 · IPv6', '双栈')}</div></div>${priceNote(a)}${sticker(a)}</div>
 <div class="tags">${map(
   a.tags.split(' · ').filter((x) => x && x !== city && x !== a.bill),
   (x) => btn('tag:' + x, x, tag === x),
 )}${!config.priceNote && a.bill ? `<span>${a.bill}</span>` : ''}<small class="${a.left != null && a.left <= 7 ? 'warn' : ''}" title="${a.expiry}">${a.left == null ? '' : (detail ? a.expiry + ' 到期 · ' : '') + a.due}</small></div>
 ${metrics(a, detail)}
 <div class="traffic">${map(
   [
     ['↑', '上行', 'u', '出站', 'tx'],
     ['↓', '下行', 'v', '入站', 'rx'],
   ],
   ([arrow, label, k, dir, total]) =>
     `<div><div>${label} <b>${arrow} ${display(a, k, a[k].toFixed(2))} <small>MB/s</small></b></div><div>${dir} <strong>${display(a, total, fmt(a[total]))} GB</strong></div></div>`,
 )}</div>
 ${feed.allowed('show_tf') ? `<div class="quota ${p >= 90 ? 'near' : ''}"><div>月流量 <b>${used}${limit ? ' / ' + limit : ''} GB</b> <strong>${limit ? p.toFixed(1) + '%' : '无配额'}</strong></div>${limit ? meter(p) : ''}<div>${a.rule} · 每月 ${a.reset} 日重置 <b>${limit ? '剩余 ' + fmt(limit - used) + ' GB' : '↑ ' + a.mt + '　↓ ' + a.mr + ' GB'}</b></div></div>` : ''}
 ${config.connections || detail ? `<div class="connections">TCP ${conn[0]}　UDP ${conn[1]}　进程 ${conn[2]}　Swap ${sw ? Math.round((su / sw) * 100) + '%' : '关闭'}</div>` : ''}
 ${feed.allowed('show_three_net_details') ? `<div class="lines">${a.channels.length === 0 ? '暂无启用线路' : full ? map(a.channels, k => route(a, k, true)) : route(a, a.channels.includes(chosen[i]) ? chosen[i] : a.channels[0], false)}</div>` : ''}
 <div class="foot">${off ? '缓存 ' + a.time : '运行 ' + a.days + ' 天'}${detail || !a.channels.length || !feed.allowed('show_three_net_details') ? '' : btn('expand:' + i, full ? '收起线路 −' : '展开线路 +')}<a href="${detail ? '#/' : '#/server/' + i}">${detail ? '返回总览' : '详情 ↗'}</a></div></article>`;
}
// Parse off-screen. Replacing the live grid (even with identical HTML) resets
// WebKit's scroll position. Keep cards keyed by server ID through sort/filter.
function patchGrid(target, next) {
  const cards = new Map([...target.children].map(el => [el.dataset.card, el]));
  let cursor = target.firstElementChild;
  for (const fresh of [...next.children]) {
    const id = fresh.dataset.card;
    const current = cards.get(id);
    const card = current || fresh;
    if (current) patchNode(current, fresh);
    if (card !== cursor) target.insertBefore(card, cursor);
    cursor = card.nextElementSibling;
    cards.delete(id);
  }
  for (const old of cards.values()) old.remove();
}

function patchNode(current, next) {
  if (current.isEqualNode(next)) return;
  if (current.nodeName !== next.nodeName) {
    current.replaceWith(next);
    return;
  }
  if (current.nodeType === Node.TEXT_NODE) {
    if (current.data !== next.data) current.data = next.data;
    return;
  }
  // Machine SVG children and their animated attributes are managed by machines.sync.
  if (current.hasAttribute('data-machine') && next.hasAttribute('data-machine') &&
      ['machine','variant','power','position','id'].every(k=>current.dataset[k]===next.dataset[k])) return;
  // Preserve local sizing and failed-flag fallback across data updates.
  for (const attr of [...current.attributes]) {
    if (attr.name === 'data-lit' && current.classList.contains('sticker')) continue;
    if (attr.name === 'style' && current.classList.contains('amount')) continue;
    if (attr.name === 'hidden' && current.classList.contains('flag')) continue;
    if (!next.hasAttribute(attr.name)) current.removeAttribute(attr.name);
  }
  for (const attr of next.attributes) {
    if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value);
  }
  if (current.id === 'grid') return patchGrid(current, next);
  patchChildren(current, next);
}

function patchChildren(target, next) {
  const children = [...next.childNodes];
  children.forEach((child, i) => {
    const current = target.childNodes[i];
    if (current) patchNode(current, child);
    else target.append(child);
  });
  while (target.childNodes.length > children.length) target.lastChild.remove();
}

function updateView(target, markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  if (target.id === 'grid') patchGrid(target, template.content);
  else patchChildren(target, template.content);
  fitPrices();
  machines.sync(app);
  syncLamps();
}

function grid() {
  hideTip();
  updateView($('#grid'), gridMarkup());
}
function gridMarkup() {
  let list = nodes.filter(
    (a) =>
      (group === '全部' || group === a.group || group === a.st.slice(2) || (group === '在线' && !a.off)) &&
      (!tag || a.tags.split(' · ').includes(tag)) &&
      [a.name, a.tags, a.city, a.sys, a.ip, a.bill]
        .join(' ')
        .toLowerCase()
        .includes(feed.safe(query).toLowerCase()),
  );
  list.sort(
    (a, b) =>
      (config.offline ? Number(a.off) - Number(b.off) : 0) ||
      {
        'CPU ↓': b.cpu - a.cpu,
        '流量用量 ↓': b.used / (b.limit || Infinity) - a.used / (a.limit || Infinity),
        到期优先: (a.left ?? Infinity) - (b.left ?? Infinity),
        节点名称: a.name.localeCompare(b.name),
      }[sort] ||
      a.position - b.position,
  );
  return map(list, (a) => card(a)) || `<p>没有匹配的节点。 ${btn('reset', '清空筛选')}</p>`;
}
function overview() {
  return `<section class="stats">${map(
    [
      ['在线', nodes.filter((a) => !a.off).length + ' / ' + nodes.length],
      ['上行', '↑ ' + display(null, 'u', sum('u').toFixed(2)) + ' MB/s'],
      ['下行', '↓ ' + display(null, 'v', sum('v').toFixed(2)) + ' MB/s'],
      ['累计出站', fmt(sum('tx')) + ' GB'],
      ['7 天内到期', nodes.filter((a) => a.left != null && a.left >= 0 && a.left <= 7).length + ' 台'],
    ],
    ([k, v], j) =>
      `<button data-do="${j === 0 ? 'group:' + k : 'assets'}" class="${j >= 3 ? 'secondary ' : ''}${group === k ? 'active' : ''}">${k} <b>${v}</b></button>`,
  )}<div id="billing" data-overview>${billing.summary(true)}</div></section>
 <nav class="filter">${map(['全部', ...new Set(nodes.map((a) => a.group).filter((x) => x !== '全部'))], (x) => btn('group:' + x, x + ' ' + nodes.filter((a) => x === '全部' || a.group === x).length, group === x))}${tag ? btn('tag:' + tag, tag + ' ×', true) : ''}<input id="search" placeholder="搜索名称、标签、地区" type="search" aria-label="搜索节点"><select id="sort" aria-label="节点排序">${options(['默认排序', 'CPU ↓', '流量用量 ↓', '到期优先', '节点名称'], sort)}</select>${btn('all', config.all ? '全部收起' : '全部展开')}</nav>
 <div id="grid">${gridMarkup()}</div><div class="key">采样记录 · 最近 12 个丢包点　<span>━ 延迟</span>　<i></i> 正常　<i class="loss"></i> 丢包　<i class="timeout"></i> 超时　— 无数据</div>`;
}

const units = ['ms', 'ms', 'ms', 'ms', 'ms', 'ms', 'ms', 'ms', '%', '%', '%', 'MB/s', 'MB/s', '', ''];
function detail(a) {
  return historyCharts.view(a);
}
function assets() {
  return `<section class="facts">明细保留原币。月均与年化按续费周期折算，含过期节点。剩余价值按到期时刻折算，未设到期日按一个周期计。</section><section class="table"><table><thead><tr>${map(['节点', '续费', '折合月费', '到期', '本月计费', '累计出站', '累计入站'], (k) => `<th>${k}</th>`)}</tr></thead><tbody>${map(nodes, (a) => `<tr><td><a href="#/server/${a.i}">${a.name} ↗</a></td><td>${a.bill}</td><td>${a.price == null ? '—' : a.currency + fmt(a.month)}</td><td>${a.expiry}</td><td>${a.used} GB</td><td>${display(a, 'tx', fmt(a.tx))} GB</td><td>${display(a, 'rx', fmt(a.rx))} GB</td></tr>`)}</tbody></table></section>`;
}
function render() {
  if (!feed.status) return;
  if (!location.hash.startsWith('#/server/')) lampModes.clear();
  nodes.forEach((a, i) => {
    if (!lampModes.has(a.i)) lampModes.set(a.i, a.position % 3 + 1);
  });
  hideTip();
  document.documentElement.dataset.skin =
    config.skin === '自动'
      ? matchMedia('(prefers-color-scheme:dark)').matches
        ? '深色'
        : '浅色'
      : config.skin;
  const a = nodes.find((a) => location.hash === '#/server/' + a.i),
    asset = location.hash === '#/assets',
    home = !asset && !a;
  const title = a ? a.name : asset ? '资产总览' : '节点总览';
  const pageTitle = feed.title + ' · ' + title;
  if (document.title !== pageTitle) document.title = pageTitle;
  updateView(app, `<header><a class="logo" href="#/">DragonBoll</a>${home ? `<h1>${feed.title === 'DragonBoll' ? '节点总览' : feed.safe(feed.title)}</h1>` : '<a href="#/">‹ 节点总览</a>'}<small id="socket">${feed.status}</small>${btn('pause', feed.stopped ? '继续连接' : paused ? '▶ 继续' : 'Ⅱ 暂停')}<a href="#/assets">资产</a>${btn('settings', '设置')}</header>${!asset ? "" : `<div id="billing">${billing.summary()}</div>`}${a ? detail(a) : asset ? assets() : overview()}`);
  if (a) {
    $('#hours').value=String(hours);
  }
  if (home) {
    $('#search').value = query;
  }
}
function settings() {
  prefs.innerHTML = `<form method="dialog"><button>关闭 ×</button></form><h2>主题设置</h2><label>外观<select id="skin">${options(['自动', '浅色', '深色'], config.skin)}</select></label>${map(
    [
      ['all', '默认展开所有线路'],
      ['connections', '显示连接数、进程与 Swap'],
      ['offline', '离线节点置底'],
    ],
    ([key, label]) =>
      `<label>${label}<input type="checkbox" data-key="${key}" ${config[key] ? 'checked' : ''}></label>`,
  )}<fieldset><legend>主机动画</legend><div class="checks devices">
   <label><input type="checkbox" id="allMachines">全部</label>
   ${map(machines.names,(name,i)=>`<label><input type="checkbox" data-model="${i}" ${config.devices.includes(i)?'checked':''}><span class="thumb">${machines.thumbnail(i)}</span>${name}</label>`)}
   </div></fieldset><fieldset><legend>资产</legend><div class="checks">${map(
    [['annual', '年化费用'], ['monthly', '月均费用'], ['remaining', '剩余价值'], ['exchange', '汇率'], ['priceNote', '便利贴显示']],
    ([key, label]) =>
      `<label>${label}<input type="checkbox" data-key="${key}" ${config[key] ? 'checked' : ''}></label>`,
  )}</div></fieldset><p>设置仅保存在当前浏览器。</p><a href="${feed.base}/admin#/admin">后台登录 ↗</a><p></p>`;
  reflectModels();
  prefs.showModal();
}
function reflectModels() {
  const all = $('#allMachines'), size = config.devices.length;
  all.indeterminate = size > 0 && size < machines.names.length;
  all.checked = size === machines.names.length;
}
function save() {
  try {
    localStorage.setItem('dragonboll-preview-1', JSON.stringify(config));
  } catch {}
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]');
  if (!el) return;
  const [action, ...parts] = el.dataset.do.split(':');
  const id = feed.safe(parts.join(':'));
  switch (action) {
    case 'settings':
      return settings();
    case 'license':
      return $('#license').showModal();
    case 'assets':
      location.hash = '/assets';
      return;
    case 'retry':
      return feed.start();
    case 'pause':
      return feed.pause();
    case 'group':
      group = group === id ? '全部' : id;
      break;
    case 'tag':
      tag = tag === id ? '' : id;
      if ($('.detail')) {
        location.hash = '/';
        return;
      }
      break;
    case 'expand':
      opened.has(id) ? opened.delete(id) : opened.add(id);
      grid();
      return;
    case 'all':
      config.all = !config.all;
      opened.clear();
      save();
      break;
    case 'curve':
      historyCharts.toggle(+id);
      break;
    case 'tab':
      tab = +id;
      break;
    case 'reset':
      group = '全部';
      query = tag = '';
      break;
  }
  render();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    query = e.target.value.trim();
    grid();
  }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.line != null) {
    chosen[el.dataset.line] = Number(el.value);
    grid();
    return;
  }
  if (el.id === 'sort') {
    sort = el.value;
    grid();
    return;
  }
  if (el.id === 'hours') {
    return feed.changeHours(+el.value);
  } else if (el.id === 'allMachines' || el.hasAttribute('data-model')) {
    const boxes = [...prefs.querySelectorAll('[data-model]')];
    if (el.id === 'allMachines') boxes.forEach(box=>box.checked=el.checked);
    config.devices = boxes.filter(box=>box.checked).map(box=>+box.dataset.model);
    reflectModels();
  } else if (el.id === 'skin') config.skin = el.value;
  else if (el.dataset.key) {
    config[el.dataset.key] = el.checked;
    if (el.dataset.key === 'all') opened.clear();
  } else return;
  save();
  render();
});

function hideTip() {
  historyCharts.clear();
  document.querySelector('.dots .selected')?.classList.remove('selected');
  tip.hidden = true;
  document
    .querySelectorAll('.wave line[visibility="visible"]')
    .forEach((l) => l.setAttribute('visibility', 'hidden'));
}

function inspect(w, j, fraction) {
  hideTip();
  const { node, k } = w.dataset,
    a = nodes.find((n) => n.i === node),
    r = w.getBoundingClientRect(),
    l = w.querySelector('line');
  const rows = feed.points(a, +k),
    range = rows.at(-1).ts - rows[0].ts;
  const x = (row) => (range ? (row.ts - rows[0].ts) / range : 0.5);
  if (fraction != null)
    j = rows.reduce(
      (best, row, i) => (Math.abs(x(row) - fraction) < Math.abs(x(rows[best]) - fraction) ? i : best),
      0,
    );
  j = Math.min(rows.length - 1, Math.max(0, j));
  w.setAttribute('aria-valuenow', j);
  const pos = x(rows[j]);
  l.setAttribute('x1', 180 * pos);
  l.setAttribute('x2', 180 * pos);
  l.setAttribute('visibility', 'visible');
  tip.textContent = new Date(rows[j].ts).toLocaleString() + '　' + rows[j].v + ' ' + units[k];
  w.setAttribute('aria-valuetext', tip.textContent);
  tip.hidden = false;
  tip.style.left =
    Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, r.left + pos * r.width - tip.offsetWidth / 2)) +
    'px';
  tip.style.top = Math.max(3, r.top - tip.offsetHeight - 5) + 'px';
}
function pointer(e) {
  const plot=e.target.closest('.graph');
  if(plot){
    const r=plot.getBoundingClientRect();
    historyCharts.inspect(plot,(e.clientX-r.left)/r.width);
    return;
  }
  const dots = e.target.closest('.dots[data-node]');
  if (dots) {
    const r = dots.getBoundingClientRect();
    inspectLoss(dots, Math.floor((dots.children.length * (e.clientX - r.left)) / r.width));
    return;
  }
  const w = e.target.closest('.wave');
  if (!w) {
    if (e.pointerType === 'mouse' || e.type === 'pointerdown') hideTip();
    return;
  }
  const r = w.getBoundingClientRect();
  inspect(w, 0, (e.clientX - r.left) / r.width);
}
document.addEventListener('pointerout', (e) => {
  if (
    e.pointerType === 'mouse' &&
    e.target.closest('.wave,.dots,.graph') &&
    !e.relatedTarget?.closest?.('.wave,.dots')
  )
    hideTip();
});
document.addEventListener('pointerdown', pointer);
document.addEventListener('pointermove', pointer);
document.addEventListener('keydown', (e) => {
  const w = e.target.closest('.wave');
  if (e.key === 'Escape') hideTip();
  const graph=e.target.closest('.graph');
  if(graph && ['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    return historyCharts.inspect(graph,null,e.key==='ArrowRight'?1:-1);
  }
  const dots = e.target.closest('.dots[data-node]');
  if (dots && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    inspectLoss(dots, +dots.getAttribute('aria-valuenow') + (e.key === 'ArrowRight' ? 1 : -1));
    return;
  }
  if (w && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    inspect(w, +w.getAttribute('aria-valuenow') + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
document.addEventListener('focusout',e=>{if(e.target.closest('.graph'))hideTip()});
document.addEventListener('pointerup',e=>{if(e.pointerType==='touch' && e.target.closest('.graph'))setTimeout(hideTip,2400)});
window.addEventListener('scroll', hideTip);
window.addEventListener('blur', hideTip);
window.addEventListener('hashchange', () => {
  tab = 0;
  feed.start();
  scrollTo(0, 0);
});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => {
  if ($('#socket')) render();
});

feed.start();
