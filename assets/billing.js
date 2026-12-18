'use strict';
// All rates share a USD base. Only the public rate table leaves the browser.
const billing = (() => {
  const currencies = new Map();
  for (const group of [
    'CNY ¥ ￥ RMB CN¥ 人民币 元', 'USD $ US$ $US USD$ $USD 美元 美金',
    'EUR € 欧元', 'GBP £ 英镑', 'HKD HK$ 港币 港元', 'TWD NT$ 台币 新台币',
    'JPY JP¥ 日元 円', 'SGD S$ 新币 新加坡元', 'CAD C$ 加元', 'AUD A$ 澳元',
    'KRW ₩ 韩元', 'INR ₹ 卢比', 'RUB ₽ 卢布', 'TRY ₺ 里拉'
  ]) {
    const [code, ...names] = group.split(' ');
    for (const name of names) currencies.set(name, code);
  }
  const code = a => {
    const key = String(a.source.currency || 'CNY').trim().toUpperCase();
    return currencies.get(key) || key;
  };
  const key = 'dragonboll.fx.usd.v1';
  let rates = {}, updated = 0, busy = false, retryAt = 0;
  const valid = x => Number.isFinite(x) && x > 0;
  try {
    const cache = JSON.parse(localStorage.getItem(key));
    if (valid(cache?.rates?.CNY) && valid(cache.time) && cache.time <= Date.now()) {
      updated = cache.time;
      rates = cache.rates;
    }
  } catch {}
  const stale = () => Date.now() - updated >= 3600000;
  async function refresh() {
    if (busy || !stale() || Date.now() < retryAt) return;
    busy = true;
    try {
      const res = await fetch('https://api.frankfurter.dev/v2/rates?base=USD', {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000)
      });
      if (!res.ok) throw Error();
      const next = {};
      for (const row of await res.json()) {
        if (row.base === 'USD' && /^[A-Z]{3}$/.test(row.quote) && valid(row.rate))
          next[row.quote] = row.rate;
      }
      if (!next.CNY) throw Error();
      rates = next;
      updated = Date.now();
      try { localStorage.setItem(key, JSON.stringify({time: updated, rates})); } catch {}
    } catch {
      retryAt = Date.now() + 300000;
    } finally {
      busy = false;
      const box = document.querySelector('#billing');
      if (box) box.innerHTML = summary(box.hasAttribute('data-overview'));
    }
  }

  function summary(overview = false) {
    if (!feed.allowed('show_price') || !nodes.length) return '';
    const foreign = nodes.some(a => a.price > 0 && code(a) !== 'CNY');
    const showRemaining = feed.allowed('show_expire') && config.remaining;
    if (overview && !(config.annual || config.monthly || showRemaining || config.exchange)) return '';
    if (foreign || (overview && config.exchange)) refresh();
    const money = amount => '¥' + amount.toLocaleString('zh-CN', {minimumFractionDigits:2, maximumFractionDigits:2});
    let monthly = 0, remaining = 0, included = 0, missing = 0, unset = 0;
    const now = Date.now();
    for (const a of nodes) {
      if (a.price == null) { unset++; continue; }
      const currency = code(a);
      let amount = a.price;
      if (amount && currency !== 'CNY') {
        const rate = currency === 'USD' ? 1 : rates[currency];
        if (!valid(rate) || !valid(rates.CNY)) { missing++; continue; }
        amount = amount / rate * rates.CNY;
      }
      included++;
      monthly += amount / a.months;
      const days = (a.expiresAt - now) / 86400000;
      remaining += !(a.expiresAt > 0) || !Number.isFinite(days) || days > 36500 ? amount :
        amount * Math.max(0, days) / a.cycleDays;
    }
    const notes = [];
    if (foreign && rates.CNY) notes.push((stale() ? '旧缓存 · ' : '') + '1 USD ≈ ¥' + rates.CNY.toFixed(4));
    if (foreign && busy) notes.push('获取汇率中');
    if (missing) notes.push(missing + ' 台缺汇率未计入');
    if (unset) notes.push(unset + ' 台未填价');
    if (overview) {
      const warning = missing || unset || (foreign && stale());
      const stat = (label, value, note = '') =>
        `<button data-do="assets" title="${note || '资产明细'}">${label} <b>${value}</b></button>`;
      const cost = (label, amount) => stat(label,
        (busy && missing ? '…' : included ? money(amount) : '—') + (warning && !busy ? ' *' : ''),
        warning ? notes.filter(n => !n.includes('USD')).join(' · ') || '使用缓存' : '');
      return [
        config.annual && cost('年化费用', monthly * 12),
        config.monthly && cost('月均费用', monthly),
        showRemaining && cost('剩余价值', remaining),
        config.exchange && stat('汇率 USD/CNY', rates.CNY ? rates.CNY.toFixed(4) + (stale() ? ' *' : '') : busy ? '…' : '—')
      ].filter(Boolean).join('');
    }
    const item = (label,value) => '<span>' + label + '<b>' + (included ? money(value) : '—') + '</b></span>';
    return '<a class="wallet" href="#/assets"><strong>资产概览 ↗</strong>' +
      (feed.allowed('show_expire') ? item('剩余价值', remaining) : '') +
      item('月均费用', monthly) + item('年化费用', monthly * 12) +
      '<small>' + notes.join(' · ') + '</small></a>';
  }
  return {summary};
})();
