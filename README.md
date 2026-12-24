# 사냥 수첩 — 몬스터헌터 월드 → 아이스본

태도·쌍검·슬래시액스·차지액스로 월드 첫 사냥부터 아이스본 최종 도전까지, 지금 만들 수 있는 장비와 발동 스킬, 다음 사냥을 보여 주는 한국어 공략 수첩입니다.

팬이 만든 비공식 자료입니다. 몬스터헌터의 명칭과 게임 자료의 권리는 CAPCOM에 있습니다.

## 자료와 권리

- 장비·스킬·소재·육질·퀘스트: [MHWorldData](https://github.com/gatheringhallstudios/MHWorldData) (MIT, 2021-03-04 판). 라이선스: `source/LICENSE-MHWorldData`
- 원자료에 없던 한국어 이름: [Kiranico 한국어판](https://mhworld.kiranico.com/ko) 목록과 대조 (`source/ko_extra.json`)
- 이벤트 배포 구분과 참가 조건: [CAPCOM 이벤트 일정표](https://game.capcom.com/world/kr/schedule-master.html), 2026-12-24 확인 (`source/event_status.json`)
- 무기와 몬스터 이미지 © CAPCOM. [Kiranico 무기](https://mhworld.kiranico.com/ko/weapons?type=3) 및 [몬스터](https://mhworld.kiranico.com/ko/monsters)에서 대조한 아이콘을 로컬 WebP로 제공. UI와 대체 표시는 자체 SVG 사용.
- docs/js/art.js 각 항목은 시트 이름, 8열 기준 0부터 시작하는 위치, 원본 식별자 순서. https://cdn.kiranico.net/file/kiranico/mhworld-web/ 아래 무기는 images/wp/icon/{식별자}.png, 몬스터는 mhw/icon/{식별자}.png. 무기군별 한국어 이름과 레어도를 함께 비교. 케스토돈은 수컷 대표 이미지 사용.
- 전투 요령, 파밍 추천, 구간 구분, 임무 순서: 편집부 정리

## 검증 기준

- 세팅에는 기준 퀘스트보다 먼저 열리는 장비만 씁니다.
- 세팅은 계산식으로 고른 결과이며 실제 사냥 시간을 잰 순위가 아닙니다.
- 확인하지 못한 한국어명, 이벤트 배포 상태, 참가 조건은 화면에 ‘미확인’으로 표시합니다.
- 완료 기록은 브라우저의 `mhw-iceborne-guide.v1`에만 저장하며 공유 주소에 넣지 않습니다.

## 만들고 검사하기

```bash
python3 tools/build_base.py
node tools/solve.mjs
python3 tools/build_site.py
node tests/validate.mjs
node tests/browser.cjs
```

`docs/`가 그대로 배포되는 정적 사이트입니다. 서버나 빌드 도구 없이 열립니다.
