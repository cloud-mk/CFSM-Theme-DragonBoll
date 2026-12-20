'use strict';
const demo = (() => {
  // City, region, group, tags, OS, price, currency, cycle, days left,
  // traffic cap (GB), billed fraction, accounting rule, baseline RTT.
  const plans = [
    ['东京 · 星野', 'jp', '亚太', 'NVMe,双线', 'Debian 12', 6, '$', 'month', 5, 1000, .92, 'sum', 38],
    ['法兰克福 · 琥珀', 'de', '欧洲', '大盘,备份', 'Ubuntu 24.04', 169.99, '￥', 'year', 143, 4000, .36, 'ul', 162],
    ['大阪 · 晴空', 'jp', '亚太', 'NVMe,计算', 'Rocky 9', 128, '¥', 'quarter', 62, 2000, .65, 'max', 52],
    ['巴黎 · 月光', 'fr', '欧洲', '中转,双线', 'Alpine 3.21', 19, '€', 'half_year', 109, 800, .48, 'dl', 180],
    ['阿姆斯特丹 · 风车', 'nl', '欧洲', '中转,NVMe', 'Debian 13', null, '$', 'year', 231, 1500, .23, 'sum', 154],
    ['横滨 · 海风', 'jp', '实验室', '测试', 'Ubuntu 22.04', 0, '¥', 'month', 18, 500, .12, 'sum', 46],
  ];
  const extra=['柏林 · 松林','神户 · 远山','里昂 · 晨光','鹿特丹 · 航线','京都 · 雨音','慕尼黑 · 云杉','札幌 · 初雪','尼斯 · 海湾','海牙 · 灯塔'];
  extra.forEach((name,j)=>plans.push([name,...plans[(j+1)%5].slice(1)]));
  const day = 86400000, MB = 1048576, start = Date.now();
  const servers = plans.map(([name, region, server_group, tags, os, price, currency,
    billing_cycle, days, traffic_limit, fraction, traffic_calc_type, rtt], i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + days);
    const total = traffic_limit * fraction;
    return {
      id: String(i + 1), name, region, server_group, tags, os, price, currency, billing_cycle,
      expire_date: Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
      ip_v4: true, ip_v6: i !== 3, boot_time: start - (13 + 11 * i) * day,
      cpu_cores: [2, 4, 8, 2, 4, 1][i%6], ram_total: [2, 8, 16, 2, 4, 1][i%6] * 1024,
      disk_total: [40, 512, 120, 30, 80, 20][i%6] * 1024, swap_total: 1024,
      traffic_limit, traffic_calc_type, reset_day: 1 + i * 3 % 28, rtt, ping_bd: false,
      tx: total * (traffic_calc_type === 'ul' ? 1 : .4) * 1024 * MB,
      rx: total * (traffic_calc_type === 'sum' ? .6 : 1) * 1024 * MB,
      offline: i >= 10, last: start,
      cpu_info: ['AMD EPYC 7B13','Intel Xeon Platinum 8370C','Ampere Altra Q80-30'][i%3],
      arch: i%3===2?'aarch64':'x86_64', kernel_version:['6.1.0-32-amd64','6.8.0-60-generic','5.14.0-503.el9.aarch64'][i%3],
      agent_version:'1.1.5',
    };
  });

  // Historic demo readings mix gradual load trends with short bursts.
  function sample(s, timestamp, cadence = 1) {
    const t = (timestamp - start) / 1000 / cadence + s.id * 83;
    const wave = period => .65*Math.sin(t / period)+.26*Math.sin(t/(period*2.37))+.09*Math.sin(t*13.3);

    const cpu = Math.min(99, (s.id === '3' ? 83 : 15 + (s.id%8) * 4) + 12 * wave(9) + 6 * wave(2));
    const data = {
      ...(s.id==='2'?{gpu_info:[{name:'NVIDIA T4',info:Math.round(36+wave(11)*14)}]}:{}),
      ...(s.id==='6'?{}:{disk:{
        read_bps: Math.round(MB*(8+6*wave(12)+1.7*wave(3))),write_bps:Math.round(MB*(3+2*wave(8))),
        read_iops: Math.round(320+108*wave(15)),write_iops:Math.round(98+67*wave(6)),
        await_ms: 2+.9*wave(7),util: 27+12*wave(8)
      }}),
      timestamp, cpu, ram_used: s.ram_total * (.32 + .06 * (s.id%7) + .09 * wave(16) + .02 * wave(3)),
      disk_used: s.disk_total * (.18 + .1 * (s.id%7) + .009 * wave(65)),
      swap_used: Math.round(130 + 85 * wave(21)),
      load_avg: [cpu / 100, .36 + .15 * wave(32), .39 + .09 * wave(90)]
        .map(n => (s.cpu_cores * n).toFixed(2)).join(' '),
      net_out_speed: Math.round(MB * (3 + 2 * wave(6) + .85 * wave(1.2))),
      net_in_speed: Math.round(MB * (6 + 4 * wave(8) + 1.7 * wave(2.5))),
      tcp_conn: Math.round(240 + 124 * wave(7)), udp_conn: Math.round(61 + 41 * wave(4)),
      processes: Math.round(101 + 8 * wave(20)),
    };
    for (const [j, key] of ['ct', 'cu', 'cm'].entries()) {
      const phase = ((Math.floor(t) + j * 19) % 83 + 83) % 83;
      const loss = phase === 26 && j === 1 ? 100 : phase < 3 ? 8+j*5 : phase===37 ? 4 : 0;
      data['loss_' + key] = loss;
      data['ping_' + key] = loss === 100 ? -1 :
        s.rtt + 13 * j + 6 * wave(4 + j) + 4 * wave(1.4 + j) + loss * 2;
    }
    return data;
  }

  function series(s, end, span, count) {
    // Keep past observations fixed between ticks. Only the leading edge is live.
    const step = span / (count - 1);
    const first = Math.ceil((end - span - start) / step) * step + start;
    const rows = [];
    for (let ts = first; ts < end; ts += step) rows.push(sample(s, ts, Math.max(1,step/1000)));
    rows.push(sample(s, end));
    return rows;
  }
  function snapshot(id, hours) {
    const now = Date.now();
    const serversView = servers.filter(s => !id || s.id === id).map(s => {
      const end = s.offline ? start - 420000 : now;
      const metrics = sample(s, end);
      const seconds = Math.max(0, end - s.last) / 1000;
      s.last = end;
      s.tx += seconds * metrics.net_out_speed;
      s.rx += seconds * metrics.net_in_speed;
      const recent = id ? [] : series(s, end, 295000, 60);
      return {
        ...s, ...metrics, report_timestamp: end, ping: recent, loss: recent,
        net_tx_monthly: s.tx, net_rx_monthly: s.rx,
        net_tx: s.tx + 914 * MB * 1024, net_rx: s.rx + 1260 * MB * 1024,
      };
    });
    if (id && !serversView.length) throw Error('找不到演示节点');
    const node = serversView[0];
    return { servers: serversView, history: id ?
      series(node, node.report_timestamp, hours * 3600000, hours>1?121:181) : [] };
  }
  function toggle(id) {
    const s=servers.find(r=>r.id===id);
    if(s){s.offline=!s.offline; s.last=Date.now()}
  }
  return { snapshot, toggle, servers, rates: { CNY: 7.2, EUR: .92 } };
})();
