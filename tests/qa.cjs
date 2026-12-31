// 사용: node tests/qa.cjs [주소]  (Playwright 필요) browser.cjs가 다루지 않는 경우의 회귀 검사
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' }; let pass = 0, fail = 0;
const ok = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x))); };
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(R, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': (T[path.extname(p)] || 'text/plain') + '; charset=utf-8' }); r.end(b); }); }).listen(0);
  const B = process.argv[2] || 'http://127.0.0.1:' + srv.address().port + '/', br = await chromium.launch(), KEY = 'mhw-iceborne-guide.v1';
  const mk = async (o = {}) => { const c = await br.newContext({ viewport: { width: 1280, height: 900 }, ...o }); await c.route(/^https:\/\//, r => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"/>' })); const p = await c.newPage(); p.setDefaultTimeout(6000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text())); return p; };
  const G = async (p, h) => { await p.goto('about:blank'); await p.goto(B + h); };
  // 한 검사가 멈춰도 나머지는 계속한다. f는 [통과 여부, 자세한 내용]을 돌려준다
  const t = async (n, f) => { let r; try { r = await f(); } catch (e) { r = [false, e.message.split('\n')[0].slice(0, 160)]; } ok(n, r[0], r[1]); };
  const shown = p => p.waitForSelector('#sheet:not([hidden]) #sheet-t'), hash = p => p.evaluate(() => location.hash);
  // 월드맵에서 고른 채집물이나 몬스터
  const picked = p => p.evaluate(() => { const b = document.querySelector('.mside [data-mp=item][aria-pressed=true],.mside [data-mp=mon][aria-pressed=true]'); return [b ? b.textContent.trim() : '', document.querySelectorAll('.mworld .mz.on').length]; });

  const sheets = async () => {
    const p = await mk(); await G(p, '#uni-ls-U4-comm');
    const r = await p.evaluate(() => {
      const D = MHW, X = new Set(), ids = [], bad = { exc: [], word: [], title: [], dead: [], empty: [] }, S = document.querySelector('.sheet-b'); let err = '';
      ['monsters', 'quests', 'items', 'skills', 'bonuses', 'sets', 'armor', 'charms', 'weapons', 'decos', 'tools', 'locs'].forEach(k => D[k].forEach(x => { X.add(x.id); ids.push(x.id); }));
      addEventListener('error', e => { err = e.message; });
      for (const id of ids) {
        err = ''; S.innerHTML = ''; history.replaceState(null, '', '#uni-ls-U4-comm--' + id); dispatchEvent(new Event('hashchange'));
        if (err) bad.exc.push(id + ' ' + err); const x = S.textContent, h = S.querySelector('h2'), w = /undefined|NaN|null|\[object|찾을 수 없는/.exec(x);
        if (w) bad.word.push(id + ' ' + w[0]); if (!h || !h.textContent.trim()) bad.title.push(id);
        S.querySelectorAll('[data-s]').forEach(b => { const s = b.dataset.s; if (!X.has(s) && !(/^x-same-/.test(s) && X.has(s.slice(7)))) bad.dead.push(id + '→' + s); });
        S.querySelectorAll('h3').forEach(e => { const n = e.nextElementSibling; if (!n || n.tagName === 'H3' || !n.textContent.trim()) bad.empty.push(id + ' ' + e.textContent); });
      }
      return { n: ids.length, bad };
    });
    const few = a => [a.length, a.slice(0, 5)], b = r.bad;
    ok('상세 창 전수 ' + r.n + '개: 예외 없음', !b.exc.length, few(b.exc)); ok('상세 창 전수: undefined, NaN, null 없음', !b.word.length, few(b.word)); ok('상세 창 전수: 제목 있음', !b.title.length, few(b.title)); ok('상세 창 전수: 끊긴 연결 없음', !b.dead.length, few(b.dead)); ok('상세 창 전수: 내용이 빈 항목 제목 없음', !b.empty.length, few(b.empty));
    await p.context().close();
  };

  const rest = async () => {
    const p = await mk();
    // 조합 목록
    const mix = () => p.evaluate(() => [document.querySelector('#mq').value, document.querySelectorAll('#mixr li').length, document.querySelector('#mixr').textContent]);
    await G(p, '#farm-mix-W01'); const all = (await mix())[1];
    await t('조합 검색: 자모를 하나씩 넣어도 결과가 끊기지 않음', async () => { const bad = []; for (const w of [['ㅂ', '부', '불', '붌', '불사', '불샃', '불사추', '불사충'], ['ㄱ', '귀', '귕', '귀이', '귀인', '귀인ㅇ', '귀인야', '귀인약']]) for (const s of w) { await p.fill('#mq', s); const m = await mix(); if (m[0] !== s || (!m[1])) bad.push(s); } return [!bad.length, bad]; });
    await t('조합 검색: 지우면 전체, 없는 이름은 안내', async () => { await p.fill('#mq', '없는이름'); const a = await mix(); await p.fill('#mq', ''); const b = await mix(); return [!a[1] && a[2].includes('일치하는 조합이 없습니다') && b[1] === all && all === await p.evaluate(() => MHW.mix.length), [a[1], b[1], all]]; });
    await t('조합 검색: 한글 조합 중에도 글자와 목록이 함께 바뀜', async () => { const c = await p.context().newCDPSession(p), o = []; await p.focus('#mq'); for (const s of ['ㅂ', '비', '빙', '비야', '비약']) { await c.send('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length }); const m = await mix(); o.push([m[0] === s, m[1]]); } await c.send('Input.insertText', { text: '비약' }); const m = await mix(); return [o.every(x => x[0] && x[1]) && m[0] === '비약' && m[1] === 3, [o, m.slice(0, 2)]]; });
    await t('조합 분류: 분류별 건수의 합이 전체와 같고 초점 유지', async () => { await p.fill('#mq', ''); let n = 0, f = true; for (const v of ['1', '2', '3']) { await p.click('[data-a=mixg][data-v="' + v + '"]'); n += (await mix())[1]; f = f && await p.evaluate(v => document.activeElement.dataset.v === v, v); } await p.click('[data-a=mixg][data-v="0"]'); return [n === all && f, [n, all, f]]; });
    await t('조합 상세: 뒤로 가면 검색어와 초점이 돌아옴', async () => { await p.fill('#mq', '비약'); await p.click('#mixr .mxr [data-s=i2045]'); await shown(p); const s = await p.textContent('.sheet-b'); await p.goBack(); await p.waitForSelector('#sheet', { state: 'hidden' }); const m = await mix(), f = await p.evaluate(() => document.activeElement.dataset.s); return [s.includes('기본 소재부터 조합하는 순서') && m[0] === '비약' && m[1] === 3 && f === 'i2045', [m.slice(0, 2), f]]; });
    // 채집 위치
    const herb = async h => { await G(p, h); await shown(p); await p.click('#sheet [data-a=spot][data-f=l1]'); await p.waitForSelector('.mpw'); await p.waitForTimeout(120); };
    await t('채집 위치: 월드맵에서 그 채집물과 구역 강조', async () => { await herb('#farm-mix-W01--i3016'); const a = await picked(p); return [a[0] === '약초' && a[1] > 0, a]; });
    await t('채집 위치: 뒤로 가면 상세 창, 앞으로 가면 강조 유지', async () => { await p.goBack(); await shown(p); const h = await hash(p); await p.goForward(); await p.waitForSelector('.mpw'); await p.waitForTimeout(100); const a = await picked(p); return [h === '#farm-mix-W01--i3016' && a[0] === '약초', [h, a]]; });
    await t('채집 위치: 랭크를 바꿔도 강조 유지, 다른 필드로 가면 해제', async () => { await p.click('[data-mp=rank][data-v=HR]'); const a = await picked(p); await p.click('.mfields [data-v=l2]'); await p.waitForFunction(() => location.hash.startsWith('#map-l2')); await p.waitForTimeout(80); const b = await picked(p); return [a[0] === '약초' && !b[0] && !b[1], [a, b]]; });
    await t('채집 위치: 같은 지도를 보던 중에도 고른 채집물로 바뀜', async () => { await herb('#farm-mix-W01--i3016'); const id = await p.evaluate(() => MHW.items.find(i => i.ko === '화약초').id); await p.evaluate(i => { location.hash += '--' + i; }, id); await shown(p); await p.click('#sheet [data-a=spot][data-f=l1]'); await p.waitForSelector('#sheet', { state: 'hidden' }); await p.waitForTimeout(150); const a = await picked(p); return [a[0] === '화약초', a]; });
    await t('채집 위치: 지도에 없는 구역이어도 주소에 null이 없음', async () => { const id = await p.evaluate(() => MHW.items.find(i => i.ko === '만드라고라').id); await G(p, '#farm-mix-W01--' + id); await p.click('#sheet [data-a=spot][data-f=l3]'); await p.waitForSelector('.mpw'); const h = await hash(p); return [!/null/.test(h), h]; });
    // 통합 검색
    const top = () => p.evaluate(() => [document.querySelector('#q').value, [...document.querySelectorAll('#qres [role=option] b')].map(e => e.textContent)]);
    await G(p, '#uni-ls-U4-comm');
    await t('검색: 모든 아이템 이름이 결과에 나옴', async () => { const m = await p.evaluate(() => { const q = document.querySelector('#q'); return MHW.items.filter(i => i.ko).filter(i => { q.value = i.ko; q.dispatchEvent(new Event('input', { bubbles: true })); return ![...document.querySelectorAll('#qres [role=option] b')].some(e => e.textContent === i.ko); }).map(i => i.ko); }); return [!m.length, m.slice(0, 5)]; });
    await t('검색: 새 아이템은 첫 결과로 나옴', async () => { const o = []; for (const s of ['약초', '귀인약', '골드 플라워']) { await p.fill('#q', s); const r = await top(); if (r[0] !== s || r[1][0] !== s) o.push([s, r[1][0]]); } return [!o.length, o]; });
    for (const s of ['비ㅈ', '비적룡']) await t('검색 「' + s + '」: 비적룡의 퀘스트와 소재를 모두 표시', async () => { await p.fill('#q', s); const r = await p.evaluate(() => { let g = 0, b; while ((b = document.querySelector('#qres .qm')) && g++ < 60) b.click(); const o = new Set([...document.querySelectorAll('#qres [role=option] b')].map(e => e.textContent)), m = MHW.monsters.find(x => x.ko === '도스기르오스').id; return [MHW.quests.filter(q => q.cat !== 'arena' && q.goals.some(y => y.m === m)), MHW.items.filter(i => i.src.some(y => y[0] === 'm' && y[1] === m))].map(a => a.map(x => x.ko).filter(k => !o.has(k))); }); return [!r[0].length && !r[1].length, { 빠진퀘스트: r[0], 빠진소재: r[1] }]; });
    await t('검색: 빠르게 이어 쓰고 지워도 글자와 결과가 맞음', async () => { await p.fill('#q', ''); await p.focus('#q'); await p.keyboard.type('귀인약약초골드 플라워', { delay: 0 }); for (let i = 0; i < 9; i++) await p.keyboard.press('Backspace'); const r = await top(); return [r[0] === '귀인' && r[1].length > 0 && r[1].every(x => x.includes('귀인')), r]; });
    await t('검색: 방향키가 끝에서 돌고 Esc는 목록, 글자 순서로 지움', async () => { await p.fill('#q', '귀인약'); const a = () => p.getAttribute('#q', 'aria-activedescendant'), o = []; for (const k of ['ArrowUp', 'ArrowDown']) { await p.keyboard.press(k); o.push(await a()); } await p.keyboard.press('Escape'); o.push(await p.inputValue('#q'), await p.isVisible('#qres')); await p.keyboard.press('Escape'); o.push(await p.inputValue('#q')); return [o.join() === 'o1,o0,귀인약,false,', o]; });
    await t('검색: Tab으로 벗어나면 결과 목록이 닫힘', async () => { await p.fill('#q', '약초'); await p.keyboard.press('Tab'); const r = await p.evaluate(() => [!!document.activeElement.closest('.searchbar'), document.querySelector('#qres').hidden]); await p.mouse.click(5, 600); return [r[0] || r[1], r]; });
    // 키보드
    for (const id of ['m17', 'i1', 's17']) await t('상세 창 ' + id + ': Tab을 눌러도 초점이 창 밖으로 나가지 않음', async () => { await G(p, '#uni-ls-U4-comm--' + id); await shown(p); const o = []; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); const x = await p.evaluate(() => { const a = document.activeElement; return document.querySelector('#sheet').contains(a) ? '' : a.className || a.tagName; }); if (x) o.push(x); } return [!o.length, o]; });
    await t('키보드만으로 메뉴 이동, 상세 창 안 이동, 닫고 초점 복귀', async () => { await G(p, '#uni-ls-U4-comm'); await p.focus('#nav a[href^="#event"]'); await p.keyboard.press('Enter'); await p.waitForSelector('#board .bdq'); await p.evaluate(() => { location.hash = '#farm-mix-W01'; }); await p.waitForSelector('#mixr'); await p.focus('#mixr [data-s=i2045]'); await p.keyboard.press('Enter'); await shown(p); await p.focus('.sheet-b .mixl [data-s]'); await p.keyboard.press('Enter'); await p.waitForTimeout(60); await p.keyboard.press('Escape'); await p.waitForSelector('#sheet', { state: 'hidden' }); const r = await p.evaluate(() => [location.hash, document.activeElement.dataset.s]); return [r.join() === '#farm-mix-W01,i2045', r]; });
    await t('뒤로, 앞으로 연타 후에도 주소와 화면이 일치', async () => { await G(p, '#uni-ls-U4-comm'); for (const h of ['#rank-hr', '#farm-mix-W01', '#map-l1', '#hunt-I04', '#layered']) { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(40); } await p.evaluate(async () => { for (const d of [-1, -1, 1, -1, -1, 1, 1, -1, -1, -1, 1, 1, 1, -1, -1]) { history.go(d); await new Promise(r => setTimeout(r, 12)); } }); await p.waitForTimeout(300); const r = await p.evaluate(() => [location.hash, document.querySelector('#nav [aria-current]').getAttribute('href'), document.querySelector('#sheet').hidden]); return [r[0].split('-')[0] === r[1].split('-')[0] && r[2], r]; });
    await t('쓰는 화면의 콘솔 오류 없음', async () => [!p.errs.length, p.errs.slice(0, 3)]);
    // 잘못된 주소와 저장값
    const alive = () => p.evaluate(() => !!document.querySelector('#main h1'));
    const tryAll = async a => { const o = []; for (const h of a) { p.errs.length = 0; await G(p, h); if (!await alive() || p.errs.length) o.push([h, (p.errs[0] || '').slice(0, 50)]); } p.errs.length = 0; return [!o.length, o]; };
    await t('잘못된 주소: 없는 값은 기본 화면으로', () => tryAll(['#%', '#%E0%A4%A', '#~', '#--', '#hunt-I99', '#map-zz-yy-xx', '#layered-zzz', '#dex-zzz', '#dex-constructor', '#tree-ls-w999999', '#farm-xxx-I99', '#setup-ls-I07-rMR999', '#uni-ls-U6-comm-m146-99', '#uni~i999999', '#uni~x-foo', '#uni~x-deco-zzz']));
    await t('잘못된 주소: constructor 같은 낱말로도 빈 화면이 되지 않음', () => tryAll(['#constructor', '#target-constructor', '#target-m31-constructor-constructor', '#hunt-constructor', '#setup-ls-constructor-basic', '#uni-ls-constructor', '#rank-constructor', '#map-constructor', '#layered-constructor']));
    await t('구간이 없는 투기대회 퀘스트에는 준비 단추가 없음', async () => { const id = await p.evaluate(() => MHW.quests.find(q => !q.seg && q.cat === 'arena').id); await G(p, '#about~' + id); const r = await p.evaluate(() => [document.querySelector('#sheet').hidden, !!document.querySelector('#sheet [data-a=prep]')]); return [!r[0] && !r[1], r]; });
    await t('잘못된 주소: 없는 퀘스트의 묶음 상세 창', () => tryAll(['#about~x-same-zzz', '#about~x-same-i1', '#about~x-deco-i1']));
    await t('깨진 저장값: 기록 칸이 null이어도 화면이 열림', async () => { const o = []; for (const [k, h] of [['done', '#hunt-W01'], ['done', '#rank-hr'], ['field', '#hunt-W01'], ['lay', '#layered'], ['dex', '#dex']]) { await G(p, '#about'); await p.evaluate(([K, k]) => localStorage.setItem(K, JSON.stringify({ v: 1, started: true, weapon: 'ls', [k]: null })), [KEY, k]); p.errs.length = 0; await G(p, h); if (!await alive() || p.errs.length) o.push([k, h, (p.errs[0] || '').slice(0, 50)]); } return [!o.length, o]; });
    await p.context().close();
    // 휴대폰
    const m = await mk({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
    await t('320px: 새 화면과 상세 창 가로 넘침 없음', async () => { const o = []; for (const h of ['#farm-mix-W01', '#farm-mix-W01--i2045', '#map-l3', '#tree-cb', '#rank-mr', '#farm-tool-W01--i3016', '#uni-ls-U4-comm--m17']) { await G(m, h); const r = await m.evaluate(() => { const s = document.querySelector('.sheet-b'); return [document.documentElement.scrollWidth, s.scrollWidth - s.clientWidth]; }); if (r[0] > 320 || r[1] > 1) o.push([h, r]); } return [!o.length, o]; });
    await t('화면 회전: 상세 창이 유지되고 닫기 단추가 보임', async () => { const o = []; await m.setViewportSize({ width: 390, height: 844 }); await G(m, '#farm-mix-W01--i3016'); for (const [w, h] of [[844, 390], [390, 844]]) { await m.setViewportSize({ width: w, height: h }); await m.waitForTimeout(200); o.push(await m.evaluate(() => { const x = document.querySelector('#sheet .x').getBoundingClientRect(); return x.width > 0 && x.top >= 0 && x.right <= innerWidth && x.bottom <= innerHeight; })); } return [o.every(Boolean), o]; });
    await t('휴대폰 가로: 월드맵이 화면보다 높지 않아 아래로 넘길 수 있음', async () => { await m.setViewportSize({ width: 844, height: 390 }); await G(m, '#map-l1'); const r = await m.evaluate(() => { const s = document.querySelector('.mstage'); return [s.offsetHeight, innerHeight, getComputedStyle(s).touchAction]; }); return [r[0] < r[1] || r[2] !== 'none', r]; });
    await m.context().close();
    const r = await mk({ reducedMotion: 'reduce' });
    await t('동작 줄이기: 채집 위치로 가도 물결 없이 강조', async () => { await G(r, '#farm-mix-W01--i3016'); await shown(r); const n = await r.evaluate(() => document.getAnimations().filter(a => a.effect.getComputedTiming().duration > 20).length); await r.click('#sheet [data-a=spot]'); await r.waitForSelector('.mpw'); const a = await picked(r), g = await r.evaluate(() => document.querySelectorAll('.mping').length); return [!n && !g && a[1] > 0, [n, g, a]]; });
    await r.context().close();
    const s = await mk(); await s.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
    await t('저장 차단: 조합 목록과 채집 위치 이동', async () => { await G(s, '#farm-mix-W01--i3016'); await shown(s); await s.click('#sheet [data-a=spot]'); await s.waitForSelector('.mpw'); const a = await picked(s); return [a[1] > 0 && !s.errs.length, [a, s.errs]]; });
  };
  await Promise.all([sheets(), rest()]);
  await br.close(); srv.close(); console.log(pass + '/' + (pass + fail) + ' 통과'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
