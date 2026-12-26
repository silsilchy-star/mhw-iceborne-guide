// 디자인 레퍼런스 찾기. 사용: node design/find.mjs [낱말...]   예) node design/find.mjs 커서   node design/find.mjs 타겟 목록
import fs from 'fs';
const { refs } = JSON.parse(fs.readFileSync(new URL('references.json', import.meta.url), 'utf8')), q = process.argv.slice(2);
const hit = refs.filter(r => q.every(w => Object.values(r).join(' ').toLowerCase().includes(w.toLowerCase())));
for (const r of hit) console.log(`[${r.kind}] ${r.name} (${r.site})${r.mock ? ' 시안 ' + r.mock : ''}\n  특징: ${r.what}\n  쓸 곳: ${r.use}${r.how ? '\n  구현: ' + r.how : ''}\n  주의: ${r.care}\n  ${r.url}\n`);
console.log(`${hit.length}/${refs.length}건. 분류: ${[...new Set(refs.map(r => r.kind))].join(', ')}`);
