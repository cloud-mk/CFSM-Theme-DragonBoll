import { Script } from 'node:vm';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'preview/public');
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
  function disconnect() { clearInterval(refresh); }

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
feed = feed.replace("info('已暂停')", "info('演示数据')");
const billing = replace(read('assets/billing.js'), "  const key = 'dragonboll.fx.", '  function summary(', `
  const rates = demo.rates, busy = false;
  const valid = x => Number.isFinite(x) && x > 0;
  const stale = () => false;
  function refresh() {}
`);
const ui = replace(read('assets/dragonboll.js'), '<a href="${feed.base}/admin', '<p></p>', '');
if (/\bfetch\s*\(|new WebSocket|\/admin/.test(feed + billing + ui)) throw Error('Unexpected network dependency');

const scripts = { feed: read('preview/demo.js') + '\n' + feed, billing, dragonboll: ui };
for (const [name, code] of Object.entries(scripts)) new Script(code, { filename: name + '.js' });

mkdirSync(resolve(out, 'flags'), { recursive: true });
cpSync(resolve(root, 'assets'), resolve(out, 'assets'), {
  recursive: true, filter: path => !path.endsWith('.js')
});
write('index.html', read('index.html'));
// The demo label is longer than the production connection indicator.
write('assets/dragonboll.css', read('assets/dragonboll.css') + `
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

// The production server normally hosts /flags. Draw the four flags locally.
for (const [code, shapes] of Object.entries({
  jp: '<rect width="30" height="20" fill="white"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
  de: '<path fill="#ffce00" d="M0 0h30v20H0z"/><path fill="#d00" d="M0 0h30v13.33H0z"/><path d="M0 0h30v6.67H0z"/>',
  fr: '<path fill="#002395" d="M0 0h10v20H0z"/><path fill="white" d="M10 0h10v20H10z"/><path fill="#ed2939" d="M20 0h10v20H20z"/>',
  nl: '<path fill="#21468b" d="M0 0h30v20H0z"/><path fill="white" d="M0 0h30v13.33H0z"/><path fill="#ae1c28" d="M0 0h30v6.67H0z"/>',
})) write('flags/' + code + '.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20">' + shapes + '</svg>');
