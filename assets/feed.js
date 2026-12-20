'use strict';
const feed = (() => {
  const nodes = [],
    routes = [],
    raw = new Map(),
    history = [],
    keys = ['ct', 'cu', 'cm', 'bd', 'node_1', 'node_2', 'node_3', 'node_4'];
  const num = (v) => (Number.isFinite(+v) ? +v : 0),
    stamp = (v) => num(v) * (+v < 1e11 ? 1000 : 1);
  const safe = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    );
  const round = (x) => +x.toFixed(2),
    gb = (x) => round(num(x) / 1073741824),
    mb = (x) => round(num(x) / 1024);
  const valid = (v) => v != null && v !== false && v !== '' && Number.isFinite(+v);
  const flag = (v) => [true, 'true', '1', 1].includes(v);
  const cycles = {
    month: [1, '月'],
    quarter: [3, '季'],
    half_year: [6, '半年'],
    year: [12, '年'],
    two_years: [24, '2年'],
    three_years: [36, '3年'],
    four_years: [48, '4年'],
    five_years: [60, '5年'],
  };
  const local = location.origin,
    baseText = document.querySelector('meta[name="apiBase"]')?.content.trim();
  let base = local,
    site = {},
    sys = {},
    active = '',
    verified = '',
    status = '',
    notice = '',
    generation = 0,
    ws,
    retry,
    heartbeat,
    deadline,
    refresh,
    paint,
    controller,
    stopped = false,
    failures = 0,
    expiry = 0;
  const clock = (a, mins = 0) => new Date((a?.last || Date.now()) - mins * 60000).toTimeString().slice(0, 8);
  const allowed = (k) => sys[k] === undefined || flag(sys[k]);
  const order = new Map();
  function rememberOrder(list) {
    order.clear();
    list.forEach((s, i) => order.set(String(s.id), i));
  }
  const diskFields = ['read_bps','write_bps','read_iops','write_iops','await_ms','util'];
  function io(row, field) {
    const value = row?.disk?.[field] ?? row?.['disk_' + field];
    return valid(value) && +value >= 0 ? +value : null;
  }
  function gpus(row) {
    let data = row?.gpu_info;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch { return []; }
    }
    return Array.isArray(data) ? data.filter(g => g && typeof g === 'object').slice(0, 16) : [];
  }
  function convert(s) {
    const i = String(s.id),
      last = stamp(s.report_timestamp || s.last_updated || s.timestamp);
    const off = last ? Date.now() - last >= 300000 : !flag(s.is_online),
      cpu = round(num(s.cpu)),
      hot = !off && cpu >= 90;
    const load = String(s.load_avg || '').match(/\d+(?:\.\d+)?/g) || [];
    const rawPrice = String(s.price ?? '').trim().replaceAll(',', '');
    const price = allowed('show_price') && valid(rawPrice) && (+rawPrice >= 0 || +rawPrice === -1)
      ? Math.max(0, +rawPrice) : null;
    const [months, label] = Object.hasOwn(cycles, s.billing_cycle) ? cycles[s.billing_cycle] : cycles.year;
    const currency = safe(s.currency || '¥'),
      bill = price == null ? '' : price ? currency + price + ' / ' + label : '免费';
    const rawExpiry = allowed('show_expire') ? String(s.expire_date ?? '').trim() : '';
    const expiresAt = /^-?\d+$/.test(rawExpiry) ? stamp(rawExpiry) : Date.parse(rawExpiry);
    const expiry = expiresAt > 0 && expiresAt < 8640000000000000
      ? (/^\d{4}-\d\d-\d\d/.test(rawExpiry) ? rawExpiry.slice(0, 10) : new Date(expiresAt).toISOString().slice(0, 10))
      : '—';
    const today = new Date(),
      left =
        expiry === '—'
          ? null
          : Math.round(
              (Date.parse(expiry) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
                86400000,
            );
    const mt = gb(s.net_tx_monthly),
      mr = gb(s.net_rx_monthly),
      type = s.traffic_calc_type;
    const used = type === 'ul' ? mt : type === 'dl' ? mr : type === 'max' ? Math.max(mt, mr) : round(mt + mr);
    const region = String(s.region || '').toLowerCase();
    const pings = keys.map((k) =>
      ['ping', 'loss'].map((m) => {
        const v = s[m + '_' + k];
        return !valid(v) ? null : round(+v);
      }),
    );
    // Keep the original CFSM indexes even when a middle probe is disabled.
    const channels = keys.flatMap((key, k) => {
      const ping = s['ping_' + key], loss = s['loss_' + key];
      if (ping === false || (ping == null && loss === false)) return [];
      const samples = active ? [history] : [s.ping, s.loss];
      const hasData = samples.some(rows => rows?.some(row =>
        valid(row[key]) || valid(row['ping_' + key]) || valid(row['loss_' + key])));
      return valid(ping) || valid(loss) || hasData || ping === null ? [k] : [];
    });
    return {
      i,
      name: safe(s.name || i),
      group: safe(s.server_group || '默认'),
      tags: String(s.tags || '')
        .split(',')
        .map((t) => safe(t.trim()))
        .filter(Boolean)
        .join(' · '),
      city: safe(s.region || '—'),
      region: /^[a-z]{2}$/.test(region) ? region : '',
      position: order.get(i) ?? 0,
      model: safe(s.cpu_info), arch: safe(s.arch), kernel: safe(s.kernel_version),
      agent: safe(s.agent_version), boot: stamp(s.boot_time), gpus: gpus(s),
      sys: safe(s.os || '—'),
      ip: [flag(s.ip_v4) && 'IPv4', flag(s.ip_v6) && 'IPv6'].filter(Boolean).join(' · ') || '—',
      last,
      time: last ? clock({ last }) : '—',
      off,
      hot,
      st: off ? '× 离线' : hot ? '▲ 高负载' : '✓ 在线',
      cpu,
      cores: num(s.cpu_cores),
      ram: mb(s.ram_total),
      ru: mb(s.ram_used),
      disk: mb(s.disk_total),
      du: mb(s.disk_used),
      sw: mb(s.swap_total),
      su: mb(s.swap_used),
      load: [0, 1, 2].map((k) => num(load[k])),
      conn: [s.tcp_conn, s.udp_conn, s.processes].map(num),
      u: off ? 0 : num(s.net_out_speed) / 1048576,
      v: off ? 0 : num(s.net_in_speed) / 1048576,
      tx: gb(s.net_tx),
      rx: gb(s.net_rx),
      mt,
      mr,
      used,
      limit: num(s.traffic_limit),
      reset: num(s.reset_day) || 1,
      rule: type === 'ul' ? '仅上行' : type === 'dl' ? '仅下行' : type === 'max' ? '取较大' : '双向',
      days: stamp(s.boot_time) ? Math.max(0, Math.floor((Date.now() - stamp(s.boot_time)) / 86400000)) : '—',
      price,
      bill,
      cycleLabel: label,
      currency,
      months, cycleDays: months >= 12 ? months / 12 * 365 : months * 30,
      month: price == null ? null : round(price / months),
      expiry, expiresAt,
      left,
      due: left == null ? '' : left < 0 ? '已过期 ' + -left + ' 天' : '余 ' + left + ' 天',
      pings, channels,
      source: s,
    };
  }
  function points(a, k, loss = false) {
    const key = keys[k],
      prefix = loss ? 'loss' : 'ping',
      s = a.source;
    const data = active ? history : s[prefix] || [];
    const out = [];
    for (const row of data) {
      const ts = stamp(row.ts || row.timestamp);
      let value;
      if (k < 8) value = row[prefix + '_' + key] ?? row[key];
      else if (k === 8) value = row.cpu;
      else if (k === 9 || k === 10) {
        const m = k === 9 ? 'ram' : 'disk',
          total = row[m + '_total'] || s[m + '_total'];
        if (total && valid(row[m + '_used'])) value = (100 * row[m + '_used']) / total;
      } else if (k === 11 || k === 12) {
        const v = row[k === 11 ? 'net_out_speed' : 'net_in_speed'];
        if (valid(v)) value = v / 1048576;
      } else value = row[k === 13 ? 'tcp_conn' : 'udp_conn'];
      if (ts && valid(value) && +value >= 0) out.push({ ts, v: round(+value) });
    }
    return out.sort((a, b) => a.ts - b.ts);
  }
  function applyUpdates(updates) {
    for (const u of updates || []) {
      const s = raw.get(String(u.serverId));
      if (!s) continue;
      for (const sample of u.samples || []) {
        const patch = sample.data || sample.payload || sample.metrics,
          ts = stamp(sample.ts || patch?.timestamp || u.reportTs);
        if (!patch || !ts || ts < stamp(s.report_timestamp || s.last_updated)) continue;
        for (const [k, v] of Object.entries(patch)) {
          if (
            /^(cpu|cpu_info|arch|os|kernel_version|agent_version|gpu_info|disk|disk_(?:read_bps|write_bps|read_iops|write_iops|await_ms|util)|cpu_cores|ram_total|ram_used|disk_total|disk_used|swap_total|swap_used|net_(in_speed|out_speed|tx|rx|tx_monthly|rx_monthly)|load_avg|processes|tcp_conn|udp_conn|boot_time|(?:ping|loss)_(?:ct|cu|cm|bd|node_[1-4]))$/.test(
              k,
            )
          )
            s[k] = v;
        }
        s.report_timestamp = ts;
        if (active) {
          if (ts - stamp(history.at(-1)?.timestamp) >= Math.max(3000, (hours * 3600000) / 240))
            history.push({ ...patch, timestamp: ts });
          while (
            history.length > 360 ||
            (stamp(history[0]?.timestamp) && stamp(history[0]?.timestamp) < Date.now() - hours * 3600000)
          )
            history.shift();
        } else
          for (const m of ['ping', 'loss']) {
            if (!allowed('show_three_net_details')) continue;
            const rows = (s[m] ??= []),
              p = { ts };
            for (const key of keys) if (valid(patch[m + '_' + key])) p[key] = patch[m + '_' + key];
            if (Object.keys(p).length > 1 && ts - stamp(rows.at(-1)?.ts) >= 60000) {
              rows.push(p);
              while (rows.length > 60 || rows[0]?.ts < ts - 7200000) rows.shift();
            }
          }
      }
    }
  }

  function token() {
    try {
      return base === local
        ? localStorage.getItem('jwt_token')
        : sessionStorage.getItem('dragonboll:' + base);
    } catch {
      return '';
    }
  }
  async function request(path, extra = {}, signal = controller.signal) {
    const headers = { ...extra };
    const jwt = token();
    if (jwt) headers.Authorization = 'Bearer ' + jwt;
    if (verified && Date.now() < expiry) headers['X-Turnstile-Verified'] = verified;
    const r = await fetch(base + '/api/' + path, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
      headers,
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
    });
    if (!r.ok)
      throw Object.assign(
        Error(
          r.status === 401
            ? '请先登录监控后台'
            : r.status === 403
              ? '访问受限或验证已过期'
              : r.status === 404
                ? '找不到节点或接口'
                : r.status === 409
                  ? '监控数据库需要升级'
                  : '请求失败 HTTP ' + r.status,
        ),
        { code: r.status },
      );
    return r.json();
  }
  function challenge(signal) {
    return new Promise((resolve, reject) => {
      const cancel = () => reject(Error('人机验证未完成，请重试'));
      signal.addEventListener('abort', cancel, { once: true });
      const mount = document.createElement('div');
      app.replaceChildren(mount);
      function show() {
        if (signal.aborted) return;
        try {
          window.turnstile.render(mount, {
            sitekey: site.turnstile_site_key,
            callback: resolve,
            'error-callback': cancel,
            'expired-callback': cancel,
          });
        } catch {
          cancel();
        }
      }
      if (window.turnstile) show();
      else {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.onload = show;
        script.onerror = cancel;
        document.head.append(script);
      }
    });
  }
  let rangeRequest, loading = false;
  async function changeHours(next) {
    if (!active || ![1,6,12,24,48,96,168].includes(next) ||
        (next > 24 && !flag(site.authorization))) return;
    rangeRequest?.abort();
    const requestId = rangeRequest = new AbortController();
    const signal = requestId.signal;
    loading = true;
    notice = '';
    render();
    try {
      const rows = await request('history/all?id=' + active + '&hours=' + next, {}, signal);
      if (signal.aborted) return;
      if (!Array.isArray(rows)) throw Error('历史数据格式错误');
      hours = next;
      history.splice(0, history.length, ...rows.sort((a,b) => stamp(a.timestamp)-stamp(b.timestamp)));
    } catch (e) {
      if (signal.aborted) return;
      if (e.code === 401 || e.code === 403) {
        hours = Math.min(hours,24);
        order.clear();
        return start(false, e.code === 401 && next > 24);
      }
      notice = '未能切换时间范围，保留原数据。';
    } finally {
      if (!signal.aborted) {
        loading = false;
        draw(true);
      }
    }
  }
  function disconnect() {
    rangeRequest?.abort();
    loading = false;
    generation++;
    controller?.abort();
    clearInterval(heartbeat);
    clearTimeout(retry);
    clearTimeout(deadline);
    clearInterval(refresh);
    clearTimeout(paint);
    paint = 0;
    if (ws) {
      ws.onclose = ws.onmessage = ws.onopen = null;
      ws.close();
      ws = null;
    }
  }
  function info(s) {
    status = s;
    const label = document.querySelector('#socket');
    if (label) label.textContent = s;
  }
  function errorView(msg) {
    app.innerHTML =
      '<section class="gate"><h2>DragonBoll</h2><p></p><a href="#/">节点总览</a>　<a id="login">后台登录</a>　<button data-do="retry">重试</button></section>';
    machines.sync(app);
    syncLamps();
    app.querySelector('p').textContent = msg;
    app.querySelector('#login').href = base + '/admin#/admin';
  }
  function draw(force = false) {
    if (
      !force &&
      (paused ||
        document.hidden ||
        !tip.hidden ||
        prefs.open ||
        document.activeElement?.matches('input, select:not(#hours), .wave, .dots') ||
        document.getSelection()?.toString())
    )
      return;
    nodes.splice(0, nodes.length, ...Array.from(raw.values(), convert));
    render();
  }
  function schedule() {
    if (!paint)
      paint = setTimeout(() => {
        paint = 0;
        draw();
      }, 750);
  }
  function connect(epoch) {
    const url = new URL('/api/ws', base);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.searchParams.set('subscribe', active || 'all');
    if (base !== local && token()) url.searchParams.set('token', token());
    info('连接中');
    const socket = (ws = new WebSocket(url));
    let last = Date.now();
    socket.onopen = () => {
      if (!active && raw.size <= 500)
        socket.send(JSON.stringify({ type: 'subscribe', scope: 'all', ids: Array.from(raw.keys()) }));
      info('实时');
      const minutes = num(site.frontend_ws_timeout_minutes);
      if (minutes > 0)
        deadline = setTimeout(() => {
          stopped = true;
          disconnect();
          info('已到时限');
          document.querySelector('[data-do="pause"]').textContent = '继续连接';
        }, minutes * 60000);
    };
    socket.onmessage = (e) => {
      if (epoch !== generation) return;
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      last = Date.now();
      failures = 0;
      if (msg.type === 'ping') socket.send(JSON.stringify({ type: 'pong', ts: msg.ts }));
      if (msg.type === 'batchUpdate' && Array.isArray(msg.updates)) {
        applyUpdates(msg.updates);
        schedule();
      }
    };
    heartbeat = setInterval(() => {
      if (Date.now() - last > 70000) socket.close();
      else if (socket.readyState === 1) socket.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
    }, 25000);
    socket.onclose = () => {
      if (epoch !== generation || stopped || document.hidden) return;
      clearInterval(heartbeat);
      clearInterval(refresh);
      clearTimeout(deadline);
      info('重连中');
      retry = setTimeout(() => start(false), Math.min(30000, 1500 * 2 ** Math.min(5, failures++)));
    };
  }
  function pause() {
    if (stopped || paused) {
      stopped = false;
      paused = false;
      start(false);
      return;
    }
    paused = true;
    disconnect();
    info('已暂停');
    if (active) render();
    document.querySelector('[data-do="pause"]').textContent = '▶ 继续';
  }
  async function syncList(epoch, signal) {
    try {
      const r = await request('servers', {}, signal);
      if (signal.aborted || !Array.isArray(r.servers)) return;
      const keep = new Map();
      for (const row of r.servers) {
        const id = String(row.id);
        if (!/^[A-Za-z0-9_.:-]+$/.test(id)) continue;
        const old = raw.get(id);
        keep.set(
          id,
          old && stamp(old.report_timestamp) > stamp(row.report_timestamp || row.last_updated) ? old : row,
        );
      }
      raw.clear();
      for (const [id, s] of keep) raw.set(id, s);
      rememberOrder(r.servers);
      sys = r.sysConfig || {};
      applyUpdates(r.latestReportUpdates);
      if (raw.size && (!ws || ws.readyState === 3)) connect(epoch);
      else if (ws?.readyState === 1)
        ws.send(
          JSON.stringify({ type: 'subscribe', scope: 'all', ids: raw.size <= 500 ? [...raw.keys()] : [] }),
        );
      schedule();
    } catch (e) {
      if (!signal.aborted && [401, 403].includes(e.code)) {
        verified = '';
        start();
      }
    }
  }
  async function start(clear = true, rangeDenied = false) {
    disconnect();
    const epoch = generation;
    if (document.hidden) return;
    if (clear) {
      app.textContent = 'DragonBoll · 加载中…';
      machines.sync(app);
      syncLamps();
    }
    const signal = (controller = new AbortController()).signal;
    try {
      if (location.protocol === 'file:')
        throw Error('请将主题安装到 CF-Server-Monitor，或通过同源 HTTP 服务访问。');
      if (baseText) {
        const u = new URL(baseText);
        if (u.protocol !== 'https:' || u.username || u.password || baseText.includes(','))
          throw Error('请配置单个 HTTPS 监控站点');
        base = u.origin;
      }
      const cfg = await request('config');
      if (signal.aborted) return;
      if (flag(site.authorization) !== flag(cfg.authorization)) {
        order.clear();
        sys = {};
      }
      site = cfg;
      if (rangeDenied && flag(cfg.is_public)) site.authorization = false;
      if (!flag(site.authorization) && hours > 24) hours = 24;
      if (!flag(cfg.is_public) && !flag(cfg.authorization))
        throw Error('此站点需要登录，完成登录后请返回并重试');
      if (flag(site.turnstile_enabled) && !flag(site.verified)) {
        verified = '';
        const value = await challenge(signal);
        const check = await request('config', { 'X-Turnstile-Token': value }, signal);
        if (signal.aborted) return;
        if (!check.verified || !check.turnstile_verified) throw Error('人机验证失败，请重试');
        verified = check.turnstile_verified;
        expiry = Date.now() + 3500000;
      }
      const url = location.hash.match(/^#\/server\/([A-Za-z0-9_.:-]+)$/);
      active = url?.[1] || '';
      if (location.hash.startsWith('#/server/') && !active) throw Error('节点地址无效');
      // Direct links need the same visible server order and visibility flags as the grid.
      const [res, directory] = await Promise.all([
        request(active ? 'server?id=' + active : 'servers'),
        active && !order.has(active) ? request('servers') : null,
      ]);
      if (signal.aborted) return;
      if (directory || !active) {
        const listing = directory || res;
        rememberOrder(listing.servers);
        sys = listing.sysConfig || {};
      }
      let rows = [],
        warning = rangeDenied ? '长周期数据需要重新登录，已恢复可用时段。' : '';
      if (active) {
        try {
          rows = await request('history/all?id=' + active + '&hours=' + hours);
          if (!Array.isArray(rows)) throw Error('历史数据格式错误');
        } catch (e) {
          if (signal.aborted) return;
          if (e.code === 401 && hours > 24 && flag(site.is_public)) {
            site.authorization = false;
            hours = 24;
            rows = await request('history/all?id=' + active + '&hours=24');
            warning = '长周期数据需要登录，已切换至 24 小时。';
          } else {
            if (e.code === 401 || e.code === 403) throw e;
            rows = [];
            warning = '历史数据暂不可用';
          }
        }
      }
      if (signal.aborted) return;
      if (active && String(res.id) !== active) throw Error('节点返回异常');
      sys = active ? { ...sys, ...res.sysConfig } : res.sysConfig || {};
      notice = warning;
      history.splice(0, history.length, ...rows.sort((a, b) => a.timestamp - b.timestamp));
      const defaults = ['电信', '联通', '移动', 'BGP', '探针1', '探针2', '探针3', '探针4'];
      routes.splice(
        0,
        routes.length,
        ...keys.map((k, i) => safe(site[(i < 4 ? 'custom_' : '') + k + '_name'] || defaults[i])),
      );
      raw.clear();
      for (const server of active ? [res] : res.servers) {
        const id = String(server.id);
        if (!/^[A-Za-z0-9_.:-]+$/.test(id)) throw Error('不支持的节点 ID');
        raw.set(id, server);
      }
      applyUpdates(res.latestReportUpdates);
      document.querySelector('footer a').title = String(site.version || '');
      info(stopped ? '已到时限' : paused ? '已暂停' : '已同步');
      draw(true);
      if (!paused && !stopped) {
        if (raw.size) connect(epoch);
        let cycles = 0;
        refresh = setInterval(() => {
          schedule();
          if (!active && ++cycles % 10 === 0) syncList(epoch, signal);
        }, 30000);
      }
    } catch (e) {
      if (signal.aborted) return;
      if (e.code === 403) verified = '';
      raw.clear();
      nodes.length = 0;
      history.length = 0;
      errorView(
        e instanceof TypeError
          ? '连接失败，请检查站点配置与网络'
          : e instanceof SyntaxError
            ? '接口响应格式错误'
            : e.message,
      );
      if (!clear && !e.code && !paused && !stopped) retry = setTimeout(() => start(false), 15000);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) disconnect();
    else if (!paused && !stopped) start(false);
  });
  window.addEventListener('pagehide', disconnect);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && !stopped && !paused) start();
  });
  return {
    nodes, routes, history, keys, stamp, valid, diskFields, io, gpus, changeHours,
    get longRange() { return flag(site.authorization); },
    get loading() { return loading; },
    start,
    points,
    allowed,
    clock,
    pause,
    safe,
    get title() {
      return site.site_title || 'DragonBoll';
    },
    get status() {
      return status;
    },
    get notice() {
      return notice;
    },
    get stopped() {
      return stopped;
    },
    get base() {
      return base;
    },
  };
})();
