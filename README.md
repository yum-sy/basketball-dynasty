# Basketball Dynasty

한국어·영어 오프라인 농구 감독 시뮬레이션. 커리어에서는 100코인으로 새 선수단을 꾸려 29경기 시즌을 운영한다. 레전더리 시즌에서는 12인 선수단으로 82경기를 치르고 15단계 타워에 도전한다.

**[GitHub Pages에서 플레이](https://yum-sy.github.io/basketball-dynasty/)**

오른쪽 위 **설정 → 언어**에서 한국어와 영어를 선택한다. 언어는 이 기기에 기억되며 두 모드의 세이브를 이어서 쓸 수 있다.

타이틀에서 모드와 구단을 고른다. 커리어는 **영입 → 실제 확률 보기 → 추첨 → 계약** 순서로 선수를 등록한다. 전술과 로테이션을 지정하고 감독실에서 경기를 시작한다. 레전더리는 매 경기 후 고정 가챠와 무작위 보상 두 개 중 하나를 고른다. 개인 훈련, 합동 훈련, 회복, 전술 강화, 집중 치료, 루키·전성기 가챠와 조건 스카우트가 후보이며 개인 훈련은 승리하면 상승량이 두 배가 된다. 조건 스카우트는 카드에 적힌 포지션·스타일·능력·수상 등 1~3개 조건을 모두 충족하는 선수를 추첨한다. 각 모드는 별도로 자동 저장된다. 설정에서 세이브 JSON을 내보내거나 복원할 수 있다.

## 실행

Node.js 24와 npm을 사용한다.

```sh
npm ci
npm run dev
```

공개판의 커리어는 가상 선수 풀을 사용한다. 레전더리 영입 보상은 실존 NBA 선수 카드만 사용한다. 승리하면 방금 상대한 구단·시즌, 패배하면 그 프랜차이즈의 역대 시즌에서 추첨한다. 2026–27 소속은 2026년 12월 4일 ESPN 30구단 명단 스냅샷이며, 현역 능력치는 이전 기록 또는 신규 선수 기본값을 이용한 게임 추정치다. 실존 선수를 쓰는 개발 프로필은 다음 명령으로 로컬에서 실행한다. 프로필을 처음 만들 때 인터넷이 필요하다. 이후 동일 프로필의 세이브로 이어서 플레이할 수 있다.

```sh
python3 -m venv .local-data/etl-env
.local-data/etl-env/bin/pip install pypdf==6.21.4
.local-data/etl-env/bin/python scripts/data_etl.py
npm run build:historical
npm run play:historical
```

## 검사 및 배포

```sh
npm run check
npx playwright install chromium
node scripts/browser-smoke.js
```

`npm run build`는 정적 파일과 오프라인 캐시 목록을 dist에 생성한다. GitHub Pages의 배포 소스를 GitHub Actions로 지정한다. main에 반영하면 검사와 오프라인 브라우저 테스트를 거쳐 배포된다. 최초 접속 후 화면 아래에 오프라인 준비 완료가 표시되면 연결을 끊어도 된다. 브라우저의 앱 설치 또는 홈 화면 추가 메뉴를 사용할 수 있다.

## 개발 문서

[전체 명세](docs/GAME_DESIGN.md) · [구현 현황](docs/IMPLEMENTATION_STATUS.md) · [기술 구조](docs/ARCHITECTURE.md) · [데이터 출처](docs/DATA_SOURCES.md) · [밸런스](docs/BALANCE.md) · [검증 결과](docs/TEST_REPORT.md) · [출시 준비](docs/RELEASE_READINESS.md) · [인수인계](docs/HANDOFF.md)
