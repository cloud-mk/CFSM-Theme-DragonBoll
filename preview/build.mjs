import { Script } from 'node:vm';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(process.argv[2] || root + '/preview/public');
const read = path => readFileSync(resolve(root, path), 'utf8');
const write = (path, data) => writeFileSync(resolve(out, path), data);

// Fail loudly if the upstream data adapters change. Never patch the source tree.
function replace(source, from, to, content) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start + from.length);
  if (start < 0 || end < 0) throw Error('Preview adapter needs updating: ' + from);
  return source.slice(0, start) + content + source.slice(end);
}
let feed = read('assets/feed.js');
feed = replace(feed, '  function applyUpdates(', '  function info(', `
  let loading=false;
  function disconnect() { clearInterval(refresh); }
  function changeHours(next) {
    hours=next;
    update();
    draw(true);
  }
  site.authorization=true;
  rememberOrder(demo.servers);

  function update() {
    const view = demo.snapshot(active, hours);
    raw.clear();
    for (const row of view.servers) raw.set(row.id, row);
    history.splice(0, history.length, ...view.history);
  }
`);
feed = replace(feed, '  function schedule()', '  function pause()', '');
feed = replace(feed, '  async function syncList(', "  document.addEventListener('visibilitychange'", `
  function start() {
    disconnect();
    if (document.hidden) return;
    active = location.hash.match(/^#\\/server\\/([0-9]+)$/)?.[1] || '';
    routes.splice(0, routes.length, '电信', '联通', '移动');
    try {
      update();
    } catch (error) {
      errorView(error.message);
      return;
    }
    info('演示数据');
    draw(true);
    if (!paused) refresh = setInterval(() => { update(); draw(); }, 2500);
  }
`);
feed = replace(feed, "    app.querySelector('#login').href", '  }', "    app.querySelector('#login').remove();\n");

const billing = replace(read('assets/billing.js'), "  const key = 'dragonboll.fx.", '  function summary(', `
  const rates = demo.rates, busy = false;
  const valid = x => Number.isFinite(x) && x > 0;
  const stale = () => false;
  function refresh() {}
`);
const ui = replace(read('assets/dragonboll.js'), '<a href="${feed.base}/admin', '<p></p>', '');
if (/\bfetch\s*\(|new WebSocket|\/admin/.test(feed + billing + ui)) throw Error('Unexpected network dependency');

const scripts = { machines: read('assets/machines.js'), charts: read('assets/charts.js'), feed: read('preview/demo.js') + '\n' + feed, billing, dragonboll: ui.replaceAll('dragonboll-preview-1','dragonboll-demo-120') + `
function simulate(el) {
  demo.toggle(el.closest('[data-card]').dataset.card);
  feed.start();
}
document.addEventListener('click', e => {
  const target=e.target.closest('article .sticker');
  if(target)simulate(target);
});
document.addEventListener('keydown',e=>{
  if(e.target.matches('article .sticker') && ['Enter',' '].includes(e.key)){e.preventDefault();simulate(e.target)}
});` };
scripts.dragonboll=scripts.dragonboll.replace('  machines.sync(app);', `  machines.sync(app);
  for(const el of app.querySelectorAll('article .sticker')){
    el.title='演示 · 点击切换在线和离线';
    el.tabIndex=0;
    el.setAttribute('role','button');
  }`);
for (const [name, code] of Object.entries(scripts)) new Script(code, { filename: name + '.js' });

mkdirSync(resolve(out, 'flags'), { recursive: true });
cpSync(resolve(root, 'assets'), resolve(out, 'assets'), {
  recursive: true, filter: path => !path.endsWith('.js')
});
const previewHtml = read('index.html').replace(/<a class="theme-version"[^>]*>([^<]+)<\/a>/,'<span>$1 · 演示</span>');
write('index.html', previewHtml);
// The demo label is longer than the production connection indicator.
write('assets/dragonboll.css', read('assets/dragonboll.css') + `
article .sticker{cursor:pointer}
@media (max-width: 380px) {
  main:has(#grid) > * { margin-inline: 2px; }
  header > * { flex-shrink: 0; }
  header { gap: 4px; }
  header button { padding-inline: 4px; }
  header .logo { font-size: 17px; }
  header #socket { font-size: 11px; }
}
`);
for (const [name, code] of Object.entries(scripts)) write('assets/' + name + '.js', code);
write('_headers', "/*\n  Content-Security-Policy: connect-src 'none'; object-src 'none'; base-uri 'none'\n");

// The production server normally hosts /flags. Draw flags locally.
const flagShapes = {
  us: '<rect width="30" height="20" fill="#b22234"/>' +
    Array.from({length:6},(_,i)=>`<rect y="${(2*i+1)*20/13}" width="30" height="1.54" fill="white"/>`).join('') +
    '<rect width="12" height="10.77" fill="#3c3b6e"/>' +
    Array.from({length:9},(_,i)=>Array.from({length:6-i%2},(_,j)=>
      `<circle cx="${1+i%2+2*j}" cy="${1.07+i*1.08}" r=".4" fill="white"/>`).join('')).join(''),
  jp: '<rect width="30" height="20" fill="white"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
  de: '<path fill="#ffce00" d="M0 0h30v20H0z"/><path fill="#d00" d="M0 0h30v13.33H0z"/><path d="M0 0h30v6.67H0z"/>',
  fr: '<path fill="#002395" d="M0 0h10v20H0z"/><path fill="white" d="M10 0h10v20H10z"/><path fill="#ed2939" d="M20 0h10v20H20z"/>',
  nl: '<path fill="#21468b" d="M0 0h30v20H0z"/><path fill="white" d="M0 0h30v13.33H0z"/><path fill="#ae1c28" d="M0 0h30v6.67H0z"/>',
};
for (const [code, shapes] of Object.entries(flagShapes)) write('flags/' + code + '.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20">' + shapes + '</svg>');

// Optional portable review copy. All art, font licenses and demo data stay local.
if (process.argv[3]) {
  const built = name => readFileSync(resolve(out,name),'utf8');
  const data = (name,type) => 'data:'+type+';base64,'+readFileSync(resolve(out,name)).toString('base64');
  const fonts=built('assets/fonts.css').replace(/url\(\.\/([^)]+)\)/g,(_,f)=>'url('+data('assets/'+f,'font/woff2')+')');
  const flags=Object.fromEntries(Object.keys(flagShapes).map(code=>[code,data('flags/'+code+'.svg','image/svg+xml')]));
  const standalone=built('index.html')
    .replace(/<link rel="stylesheet"[^>]+><link rel="stylesheet"[^>]+>/,()=>'<style>'+fonts+built('assets/dragonboll.css')+'</style>')
    .replace(/\.\/assets\/(online|server)\.webp/g,(_,key)=>data('assets/'+key+'.webp','image/webp'))
    .replace(/<script src="\.\/assets\/(\w+)\.js[^"]*"><\/script>/g,(_,key)=>{
      const script=scripts[key].replace("/flags/' + code + '.svg", "' + demoFlags[code] + '");
      return '<script>'+(key==='dragonboll'?'const demoFlags='+JSON.stringify(flags)+';\n':'')+script.replaceAll('</script','<\\/script')+'</script>';
    });
  for (const match of standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(match[1]);
  writeFileSync(resolve(process.argv[3]), standalone);
}
