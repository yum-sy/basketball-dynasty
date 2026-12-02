# 기술 구조

정적 ES 모듈 앱이다. src/ui.js가 해시 경로와 입력을 관리한다. 명령 처리의 순서는 입력 → command → 다음 스냅샷 → IndexedDB 커밋 → 화면 반영이다. command에서 예외가 발생하면 이전 진행 상태를 유지한다.

| 모듈 | 역할 |
| --- | --- |
| src/data.js, src/profile.js, data/balance.js | 정체성, 구단별 시즌, 능력치 및 추첨 분포. 아이덴티티 단위 상한 적용 후 보통 슬롯과 보장 슬롯을 별도로 추출한다. |
| scripts/data_etl.py | 해시가 고정된 원본 다운로드, 정규화, 시대 보정, 권리 제한 로컬 패키지 생성 |
| src/game.js | createGame, command, recruitmentOptions. 세이브 가능한 스냅샷을 입력받아 경기·시즌·경제·강화·보상 상태 전환을 수행한다. |
| src/league.js, src/tower.js | 라운드로빈, 순위와 시리즈, 시대별 상대 구단과 타워 후보 선정 |
| src/match.js, src/rules.js | 시드 RNG, 포제션 단위 경기, 박스 스코어 및 경기 규칙 |
| src/events.js, src/special.js, data/events.js, data/special.js | 조건부 구단 이벤트, 업적 판정, 스페셜 머신 활성 기간·대기열·재등장 |
| src/storage.js | exportSave/importSave, 비동기 load/save. 모드별 슬롯, 직전 정상 스냅샷, CRC 대신 FNV-1a 무결성 검사, 동시 수정 충돌 감지 |
| src/art.js, src/audio.js | 픽셀 코트와 선수 그림, 경기 이벤트 시각화, 사용자 입력 후 작동하는 합성 음악·효과음 |
| scripts/precache.js, public/offline.js | 빌드 파일의 내용 해시로 캐시 버전 결정. 설치 완료 전 기존 워커가 계속 동작한다. |
| tools/lab | 개발 서버의 /tools/lab/에서 선수 검색, 능력치·스프라이트 편집 및 JSON 내보내기 |

게임 진행에 필요한 입력 데이터는 시작 시 이미 로컬에 있다. 외부 스포츠 API와 인증 서버에 의존하지 않는다. 공개판 빌드 시 역사 프로필 선택을 차단한다.

언어 설정은 브라우저의 bd-language에 저장한다. 화면 렌더링 시 i18n.js가 메뉴, 농구 용어, 이벤트·업적 카탈로그를 조회해 문구와 접근성 레이블을 표시한다. 구단·선수 식별자, 선택지 값, 경기 및 세이브 데이터는 언어와 독립적으로 유지한다. 두 언어의 글꼴과 설치 메타데이터도 서비스 워커에 저장한다.
