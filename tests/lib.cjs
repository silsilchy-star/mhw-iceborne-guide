// 화면 검사가 함께 쓰는 것: docs/를 여는 임시 서버와 브라우저. 바깥 주소 요청은 막는다
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', 'docs');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
exports.open = async () => {
  const s = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': (T[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8' }); r.end(b); }); });
  await new Promise(k => s.listen(0, k)); const u = 'http://127.0.0.1:' + s.address().port + '/', b = await chromium.launch();
  return { u, b, page: async o => { const p = await b.newPage(o); await p.route(/^https:/, r => r.abort()); return p; }, end: async bad => { await b.close(); s.close(); process.exit(bad ? 1 : 0); } };
};
