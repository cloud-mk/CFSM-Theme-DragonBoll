'use strict';
// One shared time scale per detail view. Values are never interpolated across outages.
const historyCharts = (() => {
  const colors = ['#1677c4','#da5927','#168561','#8861c6','#b38719','#af527e','#188291','#785541'];
  const dashes = ['', '7 3', '8 3 2 3', '3 3', '12 3 3 3', '5 2', '1 3', '9 5'];
  // Start with the three carriers. Other enabled probes can be added from the legend.
  const hidden = new Set([3,4,5,6,7]), plots = new Map();
  const value = x => feed.valid(x) && +x >= 0 ? +x : null;
  const rate = v => value(v) == null ? null : v / 1048576;
  const percent = (used,total) => value(used) != null && total > 0 ? used / total * 100 : null;
  const axis = n => n>=10000 ? number(n/1000)+'k' : number(n);
  const number = n => n == null ? '—' : (+n.toFixed(n > 100 ? 1 : 2)).toLocaleString('en-US');
  const date = ts => new Date(ts).toLocaleString('zh-CN', {hour12:false});
  const pad = x => String(x).padStart(2,'0');
  function stamp(ts, full=false) {
    const d = new Date(ts);
    return (full || hours > 24 ? pad(d.getMonth()+1)+'/'+pad(d.getDate())+' ' : '') +
      pad(d.getHours())+':'+pad(d.getMinutes());
  }
  function nice(peak) {
    const base = 10 ** Math.floor(Math.log10(peak || 1));
    return [1,2,2.5,4,5,6,8,10].find(n=>n*base>=peak)*base;
  }
  function details(a) {
    const elapsed = Math.max(0, Math.floor(((a.off ? a.last : Date.now())-a.boot)/60000));
    const fields = [
      ['处理器', a.model], ['架构',a.arch], ['逻辑核心', a.cores ? a.cores+' 核' : ''],
      ['操作系统',a.sys], ['内核版本',a.kernel], ['探针版本',a.agent],
      ['网络',a.ip], ['地区',a.city], ['分组',a.group],
      ['系统启动',a.boot && date(a.boot)],
      [a.off?'上报时已运行':'运行时长',a.boot && Math.floor(elapsed/1440)+' 天 '+Math.floor(elapsed%1440/60)+' 小时 '+elapsed%60+' 分钟'],
      ['最近上报',a.last && date(a.last)],
      ['内存',capacity(a.ru)+' / '+capacity(a.ram)],['磁盘',capacity(a.du)+' / '+capacity(a.disk)],
      ['Swap',a.sw ? capacity(a.su)+' / '+capacity(a.sw) : '关闭'],
      ['负载 · 1 / 5 / 15 分钟',a.load.join(' / ')],
      ['累计上行 / 下行',number(a.tx)+' / '+number(a.rx)+' GB'],
      ...a.gpus.map((g,i)=>['GPU '+(i+1),feed.safe(g.name || 'GPU')+
        (value(g.info)==null?'':' · '+number(+g.info)+'%')]),
    ];
    if(feed.allowed('show_tf')) fields.push(['本月上行 / 下行',number(a.mt)+' / '+number(a.mr)+' GB'],
      ['流量计费',a.rule+' · 每月 '+a.reset+' 日重置']);
    if(a.bill) fields.push(['费用',a.bill]);
    if(a.expiresAt && a.expiry) fields.push(['到期日期',a.expiry]);
    if(feed.diskFields.some(k=>feed.io(a.source,k)>0)){
      fields.push(...feed.diskFields.map((k,i)=>{
        const v=feed.io(a.source,k);
        return [['磁盘读取','磁盘写入','读取 IOPS','写入 IOPS','等待时间','磁盘繁忙度'][i],
          v==null?'':number(i<2?rate(v):v)+[' MB/s',' MB/s','','',' ms','%'][i]];
      }));
    }
    return '<section class="host-info"><h2>主机信息</h2><dl>'+
      fields.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl></section>';
  }
  function view(a) {
    plots.clear();
    const end = Date.now(), span = hours*3600000, begin = end-span;
    const samples = feed.history.map(row=>({row,t:feed.stamp(row.timestamp || row.ts)}))
      .filter(s=>s.t>=begin && s.t<=end+1000).sort((a,b)=>a.t-b.t);
    const deltas=samples.slice(1).map((s,i)=>s.t-samples[i].t).filter(n=>n>0).sort((a,b)=>a-b);
    const gap = Math.max(10000,(deltas[Math.floor(deltas.length/2)] || span/120)*2.6);
    const col = (name,read,index=0) => ({name,index,values:samples.map(s=>value(read(s.row)))});
    const single = (name,key,format=value) => col(name,r=>format(r[key]));
    const scale = t=>Math.max(0,Math.min(1,(t-begin)/span));
    function plot(title,unit,series,limit,group='',loss=false){
      const data=series.flatMap(s=>s.values.filter(x=>x!=null));
      const max=limit || nice(data.reduce((peak,v)=>Math.max(peak,v),0));
      const id=String(plots.size);
      plots.set(id,{samples,series,begin,span,scale,unit,title,group,gap,loss});
      let lines='';
      for(const s of series){
        let path='',last=0,marks='';
        s.values.forEach((v,i)=>{
          const t=samples[i].t;
          if(v==null){last=0;return}
          const x=(1000*scale(t)).toFixed(2), y=(100-100*Math.min(1,v/max)).toFixed(2);
          const start=!last || t-last>gap;
          path+=(start?'M':'L')+x+' '+y;
          if(start || (loss && v>0)) marks+='M'+x+' '+y+'v.05';
          last=t;
        });
        const paint=`stroke="${colors[s.index]}" fill="none" vector-effect="non-scaling-stroke"`;
        lines+=`<path d="${path}" ${paint} stroke-width="2" stroke-linejoin="round" stroke-dasharray="${dashes[s.index] || 'none'}"/><path d="${marks}" ${paint} stroke-linecap="round" stroke-width="4"/>`;
      }
      const summary=series.map(s=>{
        const values=s.values.filter(x=>x!=null);
        const mean=values.length?values.reduce((x,y)=>x+y,0)/values.length:null;
        return `<div><b style="--curve:${colors[s.index]}">${s.name}</b><strong>${number(s.values.at(-1))}</strong><span>峰 ${number(values.length?Math.max(...values):null)}</span><span>均 ${number(mean)}</span></div>`;
      }).join('');
      const graph=`<div class="graph" data-chart="${id}" tabindex="0" role="slider" aria-label="${title} ${unit}" aria-valuemin="0" aria-valuemax="${Math.max(0,samples.length-1)}" aria-valuenow="${Math.max(0,samples.length-1)}">
        <div class="yaxis"><small>${axis(max)}</small><small>${axis(max/2)}</small><small>0</small></div>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
        <div class="xaxis">${[0,.25,.5,.75,1].map(p=>'<small>'+stamp(begin+span*p)+'</small>').join('')}</div>
      </div>`;
      return `<div class="plot ${loss?'lossplot':''}"><h3>${title} <small>${unit}</small></h3>${data.length?graph:'<div class="missing">暂无有效样本</div>'}<div class="readings">${summary}</div></div>`;
    }
    let body='';
    function add(title,unit,series,limit){
      body+='<section>'+plot(title,unit,series,limit)+'</section>';
    }
    if(tab===0){
      add('CPU 使用率','%',[single('CPU','cpu')],100);
      add('内存使用率','%',[col('内存',r=>percent(r.ram_used,r.ram_total||a.source.ram_total))],100);
      add('系统负载','',[1,5,15].map((n,i)=>col(n+' 分钟',r=>String(r.load_avg??r.load??'').match(/[\d.]+/g)?.[i],i)));
      add('磁盘使用率','%',[col('磁盘',r=>percent(r.disk_used,r.disk_total||a.source.disk_total))],100);
      if(a.sw) add('Swap 使用率','%',[col('Swap',r=>percent(r.swap_used,r.swap_total||a.source.swap_total))],100);
      add('进程数量','个',[single('进程','processes')]);
      a.gpus.forEach((g,i)=>add(feed.safe(g.name||'GPU')+' 使用率','%',[col('GPU',r=>feed.gpus(r)[i]?.info)],100));
    }else if(tab===1){
      if(feed.allowed('show_three_net_details') && a.channels.length){
        const enabled=a.channels.filter(i=>!hidden.has(i));
        if(!enabled.length){hidden.delete(a.channels[0]);enabled.push(a.channels[0])}
        const legend=a.channels.map(i=>`<button data-do="curve:${i}" aria-pressed="${!hidden.has(i)}" style="--curve:${colors[i]}">${routes[i]}</button>`).join('');
        const lanes=loss=>enabled.map(i=>col(routes[i],r=>{
          const key=feed.keys[i],pct=value(r['loss_'+key]);
          if(loss)return pct;
          return pct===100?null:r['ping_'+key]??r[key];
        },i));
        body+='<section class="compare"><div class="legend"><b>线路质量对比</b>'+legend+'</div>'+
          plot('延迟','ms',lanes(false),0,'net')+plot('丢包率','%',lanes(true),100,'net',true)+'</section>';
      }else if(feed.allowed('show_three_net_details'))body+='<section class="compare">暂无启用线路</section>';
      add('网络速度','MB/s',[single('上行','net_out_speed',rate),col('下行',r=>rate(r.net_in_speed),1)]);
      add('连接数量','个',[single('TCP','tcp_conn'),col('UDP',r=>r.udp_conn,1)]);
    }else{
      const io=(label,key,i=0)=>col(label,r=>key.endsWith('_bps')?rate(feed.io(r,key)):feed.io(r,key),i);
      add('读写速度','MB/s',[io('读取','read_bps'),io('写入','write_bps',1)]);
      add('读写 IOPS','次/秒',[io('读取','read_iops'),io('写入','write_iops',1)]);
      add('平均等待时间','ms',[io('等待','await_ms')]);
      add('磁盘繁忙度','%',[io('繁忙度','util')],100);
    }
    const hasIO=[a.source,...samples.map(s=>s.row)].some(r=>feed.diskFields.some(k=>feed.io(r,k)>0));
    if(tab===2 && !hasIO)body='<section class="compare">所选时段没有有效的磁盘 I/O 数据</section>';
    const ranges=[1,6,12,24,48,96,168].map(h=>{
      const lock=h>24&&!feed.longRange;
      return `<option value="${h}" ${h===hours?'selected':''} ${lock?'disabled':''}>${h>24?h/24+' 天':h+' 小时'}${lock?' · 登录后可用':''}</option>`;
    }).join('');
    return `<div class="detail">${card(a,true)}<div class="history">
      <nav>${btn('tab:0','资源历史',tab===0)}${btn('tab:1','网络与三网',tab===1)}${hasIO||tab===2?btn('tab:2','磁盘 I/O',tab===2):''}
      <select id="hours" aria-label="时间范围">${ranges}</select></nav>
      <div class="range-note" role="status">${feed.notice} ${feed.loading?'加载中…':samples.length?stamp(samples[0].t,true)+' — '+stamp(samples.at(-1).t,true)+' · '+samples.length+' 个采样点':'暂无历史样本'}</div>
      <div class="charts">${body}</div></div></div>${details(a)}`;
  }
  function clear(){
    document.querySelectorAll('.graph.focused').forEach(e=>e.classList.remove('focused'));
  }
  function inspect(el, fraction, step){
    const p=plots.get(el.dataset.chart);
    if(!p?.samples.length)return;
    const {samples,series,scale,group}=p;
    let i=+el.getAttribute('aria-valuenow');
    if(step)i=Math.max(0,Math.min(samples.length-1,i+step));
    else if(fraction!=null)i=samples.reduce((best,s,j)=>Math.abs(scale(s.t)-fraction)<Math.abs(scale(samples[best].t)-fraction)?j:best,0);
    const t=samples[i].t, x=scale(t);
    hideTip();
    const linked=group?[...plots.values()].filter(q=>q.group===group):[p];
    for(const e of document.querySelectorAll('.graph')){
      if(!linked.includes(plots.get(e.dataset.chart)))continue;
      e.style.setProperty('--pos',x*100+'%');
      e.classList.add('focused');
      e.setAttribute('aria-valuenow',i);
    }
    const text=series.map((s,j)=>{
      const vals=linked.map(q=>q.series[j].values[i]);
      const delay=group && (vals[1]===100 || (vals[0]==null && samples[i].row['ping_'+feed.keys[s.index]]<0))?'超时':number(vals[0])+' '+linked[0].unit;
      return s.name+'　'+delay+(group?'　'+number(vals[1])+' %':'');
    });
    tip.innerHTML=feed.safe(date(t))+'<br>'+text.join('<br>');
    tip.hidden=false;
    el.setAttribute('aria-valuetext',tip.innerText);
    const r=el.getBoundingClientRect();
    tip.style.left=Math.max(5,Math.min(innerWidth-tip.offsetWidth-5,r.left+x*r.width-tip.offsetWidth/2))+'px';
    tip.style.top=Math.max(4,r.top-tip.offsetHeight-5)+'px';
  }
  return {view,clear,inspect,toggle(i){if(hidden.has(i))hidden.delete(i);else hidden.add(i)}};
})();
