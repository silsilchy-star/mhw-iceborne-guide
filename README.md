# 빛기의 사냥 수첩 — 몬스터헌터 월드 → 아이스본

태도, 쌍검, 슬래시액스, 차지액스로 월드 첫 사냥부터 아이스본 최종 도전까지, 지금 만들 수 있는 장비와 발동 스킬, 다음 사냥을 보여 주는 한국어 공략 수첩이다.

팬이 만든 비공식 자료다. 몬스터헌터의 명칭과 게임 자료의 권리는 CAPCOM에 있다.

## 자료와 권리

- 장비, 스킬, 소재, 육질, 퀘스트: [MHWorldData](https://github.com/gatheringhallstudios/MHWorldData) (MIT, 2021-03-04 판). 라이선스: `source/LICENSE-MHWorldData`
- 소재 없이 받는 방어구 가디언α, 수비대α: 원자료에 없어 `source/armor_start.json`에 직접 적었다. 받는 방법은 공식 안내([수비대α](https://www.monsterhunter.com/world/pc/kr/topics/boost/), [가디언α](https://www.monsterhunter.com/world-iceborne/us/topics/free-guardian/)), 수치는 [Kiranico](https://mhworld.kiranico.com/en/armorseries/B9WJ7/guardian-a)와 대조했다. 계산기는 「빠른 진행」과 범용 「가디언α 진행」에만 쓴다
- 원자료에 없던 한국어 이름: [Kiranico 한국어판](https://mhworld.kiranico.com/ko) 목록과 대조 (`source/ko_extra.json`)
- 이벤트 배포 구분과 참가 조건: [CAPCOM 이벤트 일정표](https://game.capcom.com/world/kr/schedule-master.html), 2026-12-31 확인 (`source/event_status.json`)
- 범용 세팅의 국내 추천 근거: `source/community.json`의 `uni`. 공략 채택률 표본: `source/build_samples.json`, 집계: `source/adoption.json`. 국내 추천의 마스터 랭크 구간(`ok`)은 인벤 글의 장비 화면에서 방어구를 확인했고, 하위와 상위 구간과 채택률 표본은 검색 결과에서 확인한 자료가 많다.
- 무기 종류와 방어구 부위 아이콘: MHWorldDatabase (MIT, `docs/licenses/MHWorldDatabase.txt`), `tools/type_icons.py`로 변환. 색은 레어도 구분용으로 이 저장소에서 정했다.
- 무기와 몬스터 이미지 © CAPCOM. [Kiranico 무기](https://mhworld.kiranico.com/ko/weapons?type=3) 및 [몬스터](https://mhworld.kiranico.com/ko/monsters)에서 대조한 아이콘을 로컬 WebP로 제공. 일부 이미지 로딩 오류 시 자체 SVG를 대체 표시로 사용.
- docs/js/art.js 각 항목은 시트 이름, 8열 기준 0부터 시작하는 위치, 원본 식별자 순서. https://cdn.kiranico.net/file/kiranico/mhworld-web/ 아래 무기는 images/wp/icon/{식별자}.png, 몬스터는 mhw/icon/{식별자}.png. 무기군별 한국어 이름과 레어도를 함께 비교. 케스토돈은 수컷 대표 이미지 사용.
- 전투 요령, 파밍 추천, 구간 구분, 임무 순서: 편집부 정리

## 검증 기준

- 설명문은 두괄식으로 쓴다. 첫 줄에 핵심 한 문장(「~합니다」, 「~하십시오」)을 두고, 나머지는 마침표 없는 짧은 목록으로 나눈다. 핵심 낱말은 굵게(`**낱말**`) 표시한다.
- 근거, 출처, 계산 방식은 접어 두고, 긴 목록은 처음 8개 안팎만 펼친다. 정보를 지우지 않는다.
- 문장은 「~합니다」, 행동 지침은 「~하십시오」로 쓴다. 게임 내 스킬 설명과 퀘스트 이름은 원문을 유지하며 가운뎃점을 쓰지 않는다. 용어는 Kiranico 한국어판과 CAPCOM 일정표에서 확인한 표기를 우선한다(데미지, 퀘스트 보수, 필드, 클리어 조건, 유실물 등).
- 구간에 나오는 모든 대형 몬스터를 상대로 고를 수 있고, 추천 장비와 전체 구성(세팅 조합, 무기, 방어구 세트, 호석, 장식품)을 나눠 보여 준다.
- 로드맵 화면은 퀘스트, 몬스터, 장비를 HR/MR 순으로 놓고, 커뮤니티 자료를 최신순, 조회수순, 신뢰도순으로 정리한다. 랭크 값과 근거는 `source/ranks.json`, 자료 목록은 `source/community.json`에 있다.
- 세팅은 그 사냥이 열리는 랭크 안에서 재료가 나오는 장비만 쓴다(`tools/ranks.py`).
- 세팅에는 기준 퀘스트보다 먼저 열리는 장비만 쓴다.
- 무페토-지바, 알바트리온, 맘-타로트, 밀라보레아스는 범용 세팅의 비교 대상에서 제외하고 `source/boss.json`의 전용 세팅으로 안내한다. 알바트리온에는 얼음속성 무기만 추천한다.
- 범용 세팅은 구간 안의 나머지 모든 몬스터를 대상으로 계산하고, 전용 세팅과 비교한 비율을 추정값으로 표시한다. 채택률은 공략 기준이며 이용자 사용률이 아니다.
- 세팅은 계산식으로 고른 결과이며 실제 사냥 시간을 잰 순위가 아니다.
- 확인하지 못한 한국어명, 이벤트 배포 상태, 참가 조건은 화면에 ‘미확인’으로 표시한다.
- 완료 기록은 브라우저의 `mhw-iceborne-guide.v1`에만 저장하며 공유 주소에 넣지 않는다.

## 만들고 검사하기

```bash
python3 tools/build_base.py
node tools/solve.mjs
node tools/solve_all.mjs   # 상대별 전체 조합, 4코어에서 15분 안팎. --reuse --redo-before=102면 아이스본 초입까지만 다시 계산
node tools/solve_boss.mjs   # 강적별 전용 세팅, 1분 안팎. 근거와 요구 조건은 source/boss.json
node tools/solve_universal.mjs   # 구간별 범용 세팅, 12분 안팎. --comm이면 국내 추천만 다시 계산
python3 tools/adoption.py   # 공략 채택률
python3 tools/build_site.py
python3 tools/build_maps.py   # 월드맵 자료(docs/js/maps.js). build_site.py 다음에 실행
python3 tools/build_layered.py   # 덧입는 장비 자료와 사진 주소(docs/js/layered-data.js). build_site.py 다음에 실행
python3 tools/versions.py   # 바뀐 화면 파일의 주소 버전을 올린다. docs/를 고친 뒤 마지막에 실행
node tests/all.mjs   # 모든 검사를 나눠서 동시에 돌리고 요약. --quick이면 전체 화면 열기, 무작위 조작, 화면 밀림을 뺀다
```

`tests/all.mjs`가 돌리는 검사는 하나씩 따로 실행할 수도 있다.

| 검사 | 확인하는 것 |
|---|---|
| `tools/audit_source.py` | `source/`의 원자료 표와 손으로 채운 자료, 약 4만 7천 줄이 `data.js`에 빠짐없이 같은 값으로 실렸는지. 일부러 바꾼 값은 `source/audit_known.json`에 이유와 바꾼 값을 적는다 |
| `tools/compare_kiranico.py` | 받아 둔 Kiranico 페이지와 `data.js`를 모든 칸에서 비교. 결과(`source/coverage.json`)는 「검증 기준」 화면의 원문 대조율에 나온다. 페이지가 저장소에 없으므로 `all.mjs`에는 들어 있지 않다. `a/`(방어구 세트), `w/`(무기), `i/`(아이템), `m/`(몬스터), `q/`(임무), `p/`(스킬, 조합, 납품 등 목록)와 `decos.html`, `armor.html`을 담은 폴더를 넘긴다 |
| `tests/audit-self.py` | 표마다 값 하나를 일부러 틀리게 해서 위 대조 도구가 잡아내는지 |
| `tests/validate.mjs` | 자료끼리의 모순, 해금 조건, 고친 값 유지. 장비의 해금 시점은 소재와 조건에서 다시 계산해 비교한다 |
| `tests/rebuild.py` | 임시 폴더에서 다시 만든 자료가 지금 사이트 자료와 같은지. 원자료만 고치고 다시 만들지 않았거나 `docs/js`를 손으로 고치면 걸린다 |
| `tools/versions.py --check` | 화면 파일이 바뀌었는데 주소의 `?v=`가 그대로인지. `--check` 없이 실행하면 버전을 올려 준다 |
| `tests/mutate.mjs` | 검사의 검사, 1분 안팎. 자료의 칸마다 틀린 값을 넣어 어떤 칸이 검사를 빠져나가는지 잰다. `all.mjs`에는 넣지 않았으므로 자료 칸이나 검사를 바꾼 뒤 따로 실행한다 |
| `tests/browser.cjs`, `qa.cjs`, `bot.cjs` | 화면 동작. `browser.cjs`는 `PART=1`부터 `PART=6`까지 나눌 수 있다 |
| `tests/crawl.cjs` | 모든 화면과 상세 창을 열어 빈 값, 표현, 넘침, 겹친 id |
| `tests/monkey.cjs` | 무작위 조작 중 오류 |
| `tests/shift.cjs` | 느린 기기에서 화면 밀림 |

`docs/`가 그대로 배포되는 정적 사이트다. 서버나 빌드 도구 없이 열린다.

## AI 길잡이 (시험판)
- **Claude 아티팩트에서만** 켜진다(`docs/js/bot.js`). 공개 사이트에서는 파일도 받지 않는다. API 키는 어디에도 넣지 않는다.
- 수첩의 상세 창과 세팅, 사냥 순서를 도구로 읽고 답한다. 질문은 보는 사람의 Claude 사용량을 쓴다.
- 대화는 저장하지 않는다.

## 추가 이미지
- 방어구와 소재, 장식품, 퀘스트는 [Kiranico](https://mhworld.kiranico.com/ko/)의 한국어 이름과 대조했다. © CAPCOM. 이미지가 없는 방어구는 해당 부위의 등급 아이콘을 쓴다. 원본 파일 이름은 대소문자만 다른 것이 있어(b2fLP와 b2flP 등) 받을 때 덮어쓰지 않게 한다. 세트 대표 이미지는 상의 또는 첫 부위다.
- 호석, 스킬 및 메뉴에는 [MHWorldDatabase](https://github.com/gatheringhallstudios/MHWorldDatabase/tree/1c7b972f29161e618c2019f260958e02bcdb2cf4/app/src/main/res)의 아이콘을 변환해 사용했다. MIT 고지는 docs/licenses/MHWorldDatabase.txt에 있다. 호석은 레어도별, 스킬은 MHWorldData의 색상별로 구분한다. 확인과 방향 기호는 글자다.
- docs/js/guide-art.js는 항목 ID를 시트 이름과 8열 기준 인덱스에 연결한다. source/guide-art.json은 각 칸의 출처다. PNG는 https://cdn.kiranico.net/file/kiranico/mhworld-web/ 아래의 경로이고 나머지는 Android 리소스 이름 및 적용한 색상이다.
- 밀라 태도 2종은 Kiranico의 제작 화면 이미지를 사용했다. 카서스체인은 [Fextralife](https://monsterhunterworld.wiki.fextralife.com/Accursed+Chain)의 렉스체인 계통 이미지로 대체했다. 이 세 항목은 guide-art.js가 art.js보다 우선한다.

목록과 세팅 화면은 무기 그림 대신 종류 아이콘을 쓴다. 무기 그림은 장비 상세 창(`docs/js/gear-photo.js`)과 `docs/layout-w04.html`에서 쓴다.

화면 테마는 `tools/build_themes.py`의 `THEMES`에 색상각으로 정의한다. css의 색을 고치거나 더한 뒤에는 `python3 tools/build_themes.py`를 실행한다. 색 값이 `var(--역할_색,원래 색)`으로 감싸이고 `docs/css/themes.css`가 다시 만들어진다. 기본 테마는 원래 색을 그대로 쓴다. 사냥터 테마의 지형 실루엣은 같은 파일의 `scenes()`에서 직접 그린 도형이고, 가장 진한 부분에서도 글자 대비가 4.5보다 낮으면 만들기를 멈춘다. 이벤트 게시판, 월드맵, 속성과 경고 색은 테마를 따르지 않는다. `tests/theme.cjs`가 모든 테마의 글자 대비(보통 글자 4.5, 큰 글자 3)를 확인한다.

장비 상세 창의 전신 사진은 같은 모습인 덧입는 장비의 사진이다. `python3 tools/gear_look.py`(numpy, Pillow 필요)가 부위 그림을 비교해 모든 부위의 평균 차이가 1.5 미만인 세트만 `source/gear_look.json`에 연결하고, 부위 그림이 없는 세트는 이름이 같은 의상만 잇는다. 그다음 `build_layered.py`를 실행한다. 연결하지 못한 세트는 전신 사진 미확인으로 표시한다.

무기 선택 화면은 Kiranico 제작 미리보기를 확대하고 밝기를 조정했다. 원본은 https://cdn.kiranico.net/file/kiranico/mhworld-web/images/wp/factory/ 아래 swo/VLuKIGB.jpg, sou/2lFb7CY7.jpg, saxe/GeUDXUq9.jpg, caxe/o2T0Sz.jpg이다. © CAPCOM.
추천 세팅 및 첫 화면의 무기 133종은 같은 제작 미리보기를 사용한다. docs/js/forge.js에서 무기 ID별 시트와 3열 기준 위치를 조회한다. 원본 경로는 docs/js/art.js의 무기 식별자에 .jpg를 붙여 확인할 수 있다.

## 덧입는 장비
- `source/item_sources.json`은 원자료에 입수처가 없던 소재 61종의 입수처와 덧입기 전용 소재 43종이다. `ev`는 근거 주소이며 `game`은 게임 속 아이템 설명이다. 퀘스트 확률은 `source/quest_rewards.csv`에 있는 값만 쓰고, 없으면 확률 미확인으로 표시한다. 인도하는 땅의 구역과 채집 등급은 GameWith 소재별 글을 따른다.
- `source/extra_tables.json`은 Kiranico 한국어판에서 대조한 표다. 퀘스트 516건의 제한 시간, 인원, 실패 조건, 인원별 체력(`quest`), 채집점별 평소와 증식 중 확률(`gather`), 동료 탐험대 보수(`safari`), 레어도와 매각가(`values`), 콜라보 방어구 35부위의 소재(`craft`), 100% 확정 보수(`reward`). `gather`는 `build_base.py`가, 나머지는 `build_site.py`가 넣는다.
- `source/weapon_unlock.json`은 Kiranico 한국어판 무기 표에서 옮긴 비용과 발생 조건이다. 형식은 `이름: [비용, [[q 임무|m 몬스터|i 소재, 값]]]`.
- `source/gear_unlock.json`은 방어구와 호석의 발생 조건, 무기 표에 없는 스토리 완료 조건(`weaponEnd`)이다. 게임 자료의 번호를 무기 조건과 맞춰 풀었다. 「스토리 완료」(`e`)는 진행 번호의 순서로 판단한 추정이다.
- **발생 조건이 여럿이면 하나만 채우면 된다.** `build_base.py`와 `ranks.py`는 가장 먼저 채워지는 조건을 해금 시점에 반영한다. 모두 채워야 한다고 보면 레어 6 크룰페인이 아이스본 임무를 요구하게 되고, 인벤 공략의 생산 시점(MR 7~9에 EX나르가)과도 어긋난다.
- 양동주【3】, 낙법주【3】, 삭격주【3】의 레어도는 게임 자료와 MHWorldData가 같은 11을 쓴다. mhw-db의 9는 따르지 않는다.
- `source/extra_gear.json`의 `ps4`는 PS4 전용 방어구 4세트(에일로이α와 γ, EX실드위버, EX바누크α)다. 수치는 mhw-db, 세트 이름은 CAPCOM 한국어 일정표, 부위별 스킬은 GameWith 글의 검색 요약으로 맞췄다. 부위 이름은 같은 계열의 표기 규칙을 따른 것이라 확정이 아니다. `whole`은 다른 방어구와 섞을 수 없는 원세트 방어구이며, 공식 일정표나 공략 글에 그렇게 적힌 10세트에만 넣는다. 둘 다 추천에는 쓰지 않는다.
- `source/patch_quests_monsters.json`은 원자료에 없는 PS4 전용 퀘스트 3건과 몬스터 3종의 공격 정보, PS4 전용 표시다. 근거 주소를 함께 적었고 추천 계산에는 쓰지 않는다.
- `source/monster_parts.json`은 Kiranico 한국어판의 부위 내구도, 꼬리 절단 값, 인도하는 땅 지대 Lv1 체력이다. `source/quest_mul.json`은 임무 500개의 몬스터 1,384줄에 걸리는 인원별 배율(공격력, 부위, 기절, 기력 감소, 올라타기)이다. 절단 값이 있는 50종은 꼬리 갈무리 소재가 있는 50종과 일치한다. 최종 계산식은 확인하지 못해 계산하지 않는다.
- `docs/js/board.js`는 이벤트 퀘스트 게시판이다. `source/event_status.json`에서 배포 중(on)과 2주 교대(rot)인 퀘스트만 싣는다. 판과 문양은 직접 그렸으며 게임 화면을 쓰지 않는다.
- `source/monster_rewards_fix.json`은 몬스터 소재표 보완이다. 조건별 확률 합계는 100%여야 한다. 맘-타로트, 가우시카, 보와보와는 부위나 개체마다 표가 달라 가장 높은 확률만 싣고 그렇게 적는다.
- `source/quest_rewards_full.json`은 임무 516건의 전체 보수표, 랭크 포인트(원문의 HR 값), 보급물자다. 확률 칸은 합계가 100%이며, 같은 소재가 확정과 확률로 두 번 나오는 것도 그대로 싣는다.
- `source/hunt_rank.json`은 CAPCOM이 2020년에 발표한 수렵 수 순위다. 원문을 열지 못해 검색 결과의 발췌로 확인했으며, 집계 기간과 출처를 함께 보여 준다. 수렵 수와 이벤트 수주 수는 자료가 없어 싣지 않는다.
- `source/crowns.json`은 Kiranico 한국어판에서 옮긴 대형 몬스터 71종의 금관 크기 기준과 임무별 금관 확률이다. 몬스터 쪽 표와 퀘스트 쪽 크기 분포를 맞춰 보고, 크기가 고정된 임무는 퀘스트 쪽을 따랐다.
- `source/canteen.json`은 Kiranico 한국어판에서 옮긴 식사 스킬 56종, 식재료 114종, 현상금 184건이다. 원본의 ×1, ×2, ×3은 단계이고 필요한 식재료는 2개, 4개, 6개다.
- `source/extras.json`은 Kiranico 한국어판에서 옮긴 마카연금(결과물 236종, 재료 357종), 동반자 장비 414종, 치장품 183종이다. 이 가운데 이름이 Unavailable인 무기 1종은 화면에 넣지 않는다.
- 게임 자료에는 있지만 넣지 않은 퀘스트: 「진혼곡이 들려 온 날」(62801), 「열기에 이끌리는 이유」(65801), 「멸망해 가는 것들에 사랑을 담아」(66823). CAPCOM 일정표와 Kiranico에 없고, 배포되지 않은 이벤트로 알려져 있다.
- `source/cat_craft.json`은 동반자 장비 447종의 생산 소재와 발생 조건, 그리고 Kiranico에 빠진 34종이다. 게임 자료의 생산 표를 이름 순서로 잇고, 장비 설명에 나오는 몬스터와 소재의 몬스터가 맞는지 확인했다. 34종 중 29종은 수치가 미확인이다.
- `source/carry.json`은 탕화 암석처럼 들고 옮기는 납품 물건의 위치와 경로다. 퀘스트 상세 창에 지도로 나온다.
- `source/free_gates.json`은 자유 퀘스트와 특별 임무가 열리는 조건이다. `build_site.py`가 빈 곳에만 채운다. 모르는 퀘스트는 `unknown`에 번호로 남기고 화면에 「미확인」으로 표시한다. 먼저 완료할 임무보다 앞 구간에 놓이는 퀘스트는 `build_base.py`의 `LATE`에서 옮긴다.
- `docs/js/track.js`는 오른쪽 「추적」 창이다. 몬스터는 랭크별로 가장 먼저 열리는 임무, 선행 임무, 추천 퀘스트, 휴식처를 잇고, 소재는 입수처마다 「남은 임무 수 + 예상 사냥 횟수」를 계산해 작은 순서로 보여 준다. 본체 갈무리 3회와 모든 부위 파괴를 가정한 추정이며, 이벤트 퀘스트와 특수 격투장은 뒤로 미룬다. 특수 격투장은 같은 랭크에서 그 몬스터를 포획해야 열리므로 첫 해금으로 보지 않는다(`tools/build_site.py`에서 조건 표시, 출처 Game8 [자유 퀘스트 목록](https://game8.co/games/Monster-Hunter-World/archives/292426), 아이스본은 [SegmentNext](https://segmentnext.com/monster-hunter-world/quests/iceborne-optional)에서도 확인). 이벤트에서만 만나는 몬스터의 소재에는 배포 확인 단계를 넣는다. 특수 장비의 입수와 강화 퀘스트가 열리는 조건은 `source/tools.json`의 문장에서 `tools/build_site.py`가 옮긴다. 퀘스트 상세의 「여는 순서」는 `pre`를 거슬러 올라가 그린다. 완료 기록이 없으면 랭크로 지난 임무를 추정한다.
- `docs/js/event-link.js`는 이벤트와 파밍 화면을 잇는다. 이벤트마다 모을 수 있는 것을 한정 소재, 구슬(확정 또는 30% 이상), 갑옥과 커스텀 강화 소재(확정), 덧입기 소재, 파밍 추천, 금관 확률 12% 이상으로 계산한다. 수첩에 없는 무기 종류는 `source/event_gear.json`에서 읽는다. 주소는 `#event-목적-랭크`와 `#event-퀘스트`이며, 예전 `#farm-board-구간`도 이벤트 화면을 연다.
- 타겟 세팅(`docs/js/target.js`): 몬스터 검색과 난도 선택으로 무기별 세팅, 얻는 아이템, 약점 부위, 등장 장소, 준비물 조합을 한 화면에 보인다. 주소는 `#target-몬스터-난도`. 무기별 순위는 같은 무기 안의 화력 추정값이며 수비대 무기는 순위에서 뺀다. 구간별 세팅 상세는 `#setup-…`에 그대로 있다
- 조합과 재료 추적(`docs/js/craft.js`): 타겟 세팅의 다섯째 칸과 파밍의 조합 목록이 같은 화면을 쓴다. 조합식은 `D.mix`, 입수처는 추적 창의 계산, 지도의 점은 월드맵 자료를 그대로 읽는다. 지도에 좌표가 없는 재료는 구역 한가운데에 점선 테두리로 표시한다. 재료 그림은 `MatArt.pic`이 전용 그림, 채집물 그림, 같은 아이콘 순으로 찾고, 연기옥과 투척나이프만 직접 그린 그림이다.
- `docs/js/jewel.js`는 장식주 파밍 화면이다. 구슬별 감정 확률(`source/deco_rates.json`)에 퀘스트 보수와 조사 보수 확률을 곱해 유리한 곳을 고른다. 퀘스트는 확정 보수와 추첨 한 칸, 조사는 보라색 보수 한 칸만 계산하므로 예상 횟수는 실제보다 많게 나온다. 보수 칸 수의 자료가 없기 때문이다.
- `docs/js/dex.js`는 생태 도감이다. 번호는 게임 아이템 목록 순서이고 `source/endemic.json`의 `cond`가 출현 조건이다. 자료끼리 다르면 한쪽을 고르지 않고 「자료마다 다름」과 그 내용을 적는다. 위치 지도는 월드맵과 같은 `docs/js/maps.js`의 구역을 쓰고, 구역 안의 자리는 자료에 있는 것만 `cond.p`에 적는다. 환경 생물 98종의 게임 화면과 렌더 이미지는 `docs/art/endemic/`에 있고, 이름별 연결은 `docs/js/dex-art.js`, 이미지 출처는 [환경 생물 이미지 자료](docs/licenses/endemic.md)에 기록한다.
- `source/layered.json`은 월드부터 아이스본까지 의상 269종의 이름, 소재, 조사 포인트, 관련 퀘스트와 출처다. 화면은 `docs/js/layered.js`다.
- 착용 화면은 [GameWith](https://gamewith.jp/mhw/86301) 266종과 Fextralife의 도베르β, 바누크, 아르테미스 방어구 외형 3종을 원본 URL로 표시한다(© CAPCOM). 외부 서버가 응답하지 않으면 출처 링크를 이용한다.
- [MHW-Editor 게임 문구](https://github.com/Synthlight/MHW-Editor/tree/3c7b46c310d16bc505ab7c6262860e20c2b9ce00/Assets/ArmorData)의 jpn_armorData.json에서 【이름】衣装과 별도 표기된 鎧武者, 暁ノ武士【寂】, 暁ノ武士【誉】를 묶고 kor_armorData.json의 같은 키로 한국어 이름을 대조했다. 공백 차이는 무시했다. 267종의 키 1,207개와 PS4 전용 에일로이, 바누크의 빈 키 목록은 사진 주소와 함께 source/layered-proof.json에 기록했다.
- [FairTransmog](https://github.com/odt1/MHW-FairTransmog/blob/9f27f1e9cfcd52215f2781a4177a23ca5a670d7e/ARMOR_IDS.md)의 PC판 Layered 260종과 전신 7종으로 총수도 대조했다. マッスルβ는 게임 문구에 없어 제외했다. 배포 종료 의상은 포함하며 무기와 동반자 장비는 제외한다.
- 소재: [GameWith](https://gamewith.jp/mhw/article/show/86301), [Game8](https://game8.jp/mhw/296577). 두 자료가 다르면 `alt`에 함께 적고 화면에도 표시한다. 이벤트 의상: [공식 일정표](https://game.capcom.com/world/kr/schedule.html).

## 월드맵
- `source/maps.json`은 필드 7곳의 지형 윤곽, 구역, 채집 지점, 캠프, 구역별 채집 목록과 인도하는 땅의 지대 Lv별 출현표다. `tools/build_maps.py`가 이름과 서식 구역을 합쳐 `docs/js/maps.js`를 만든다. 화면은 `docs/js/map.js`다.
- 지도 이미지 © CAPCOM. Game8의 층별 지도 16장과 [GameWith](https://gamewith.jp/mhw/166852)의 인도하는 땅 3장을 WebP로 변환했다. 구역 선택과 위치 표시는 기존 좌표계를 유지하며 이미지 로드 실패 시 기존 약도를 사용한다. 인도하는 땅 지도에 인쇄된 채집 기호는 표식 필터와 별개다.
- 필드 및 캠프 아이콘은 MHWorldDatabase, 채집물 및 환경생물 아이콘은 Kiranico 자료를 사용했다. 일부 항목은 같은 분류의 대표 그림이다. 원본 URL, 층별 좌표 보정과 아이콘 대응표는 source/map-art.json에 있다.
- 구역별 채집물: [Game8](https://game8.jp/mhw)의 필드별 채집표와 MHWorldData. 몬스터 이동 구역: MHWorldData(월드 본편). 인도하는 땅: [출현 몬스터](https://game8.jp/mhw/292844), [지대 Lv](https://game8.jp/mhw/290800), [채집 지점](https://gamewith.jp/mhw/article/show/10998).
- 환경생물의 한국어 이름과 조건: 인벤 [환경생물 57종](https://www.inven.co.kr/board/mhf/3749/1833), [희귀 환경생물 가이드](https://www.inven.co.kr/webzine/news/?news=234289&site=mhf). 슬링어 탄: 인벤 [슬링어 설명](https://www.inven.co.kr/board/mhf/3749/3574).
- 독기의 골짜기와 바다 건너 극한지는 Game8 구역별 지도에서 지점의 위치와 종류까지 확인했다. 지점마다 나오는 소재는 구역 목록의 후보로 표시한다. 두 필드의 슬링어 탄 위치와 인도하는 땅 빙설 지대의 채집 위치는 미확인이다. 육산호의 대지 14번 구역은 지도에서 위치를 확인하지 못해 목록으로만 제공한다.
- 개밋둑의 황야 쿠루루야크의 이동 구역은 원자료 표기 「2～,11,12」를 2번부터 12번까지로 읽었다.
- 수집 기록은 `mhw-iceborne-guide.v1`의 `map`에 저장한다.

## 화면 글꼴

화면 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard) 1.3.9입니다. `docs/fonts/pretendard/`에 원본 파일을 그대로 두었고 SIL Open Font License 1.1을 따릅니다. 화면에 나온 글자가 들어 있는 조각만 내려받습니다. 일반 글자는 13px 이상으로 하며, 휴대폰의 아래쪽 메뉴와 폭 350px 이하의 진행 지도만 12px대입니다.
