# 다음 개발 세션

2026년 12월 3일 기준 시즌 검증과 이중 언어 UI 변경은 `balance/season-validation` 브랜치와 PR #6에서 진행했다. 이 문서를 작성할 때 확인한 UI 검사 커밋은 `41a705b`이며, 공개 배포 브랜치는 `main`이다. 이후의 병합·출시 여부와 실제 SHA는 저장소와 Actions에서 확인한다. [PR #6](https://github.com/yum-sy/basketball-dynasty/pull/6) · [배포 기록](https://github.com/yum-sy/basketball-dynasty/actions/workflows/pages.yml)

1. AGENTS.md, GAME_DESIGN.md, DECISIONS.md, IMPLEMENTATION_STATUS.md를 읽고 `git status -sb`, `git log -1`로 브랜치와 최신 커밋을 확인한다.
2. `npm ci`, `npm run check`로 빌드한다. `node scripts/browser-smoke.js`, `node scripts/language-ui.js`, `node scripts/update-smoke.js`로 공개 프로필의 오프라인·언어 전환·업데이트를 검사한다. 역사 프로필의 로컬 설치와 공개 재배포 조건은 DATA_SOURCES.md에 있다.
3. TEST_REPORT.md에서 표본별 엔진 버전을 확인한다. 1,000구단 × 30시즌과 10,000회 타워 분산 실험은 `10d0826`에서 완료했다. 체력·경제 변경 이후에는 100시즌 연속 커리어와 4개 전략 100회 도전을 다시 실행했다. 같은 조건의 대규모 재검증에는 Season balance sample 워크플로를 사용한다.
4. 장기 저장 회귀는 TEST_REPORT.md의 100시즌 세이브 생성·재가져오기 절차로 점검한다. 새 세이브 스키마가 도입되면 이전 공개 버전의 실제 내보내기 파일을 추가해 마이그레이션을 검사한다.
5. 후속 우선순위는 최신 버전의 성장 전략별 타워 편차와 커리어 현금 축적, 역사 데이터 재배포 권한, 실제 iPad·폴더블의 설치·배터리·회전 확인이다. [데이터 이슈](https://github.com/yum-sy/basketball-dynasty/issues/1) · [밸런스 이슈](https://github.com/yum-sy/basketball-dynasty/issues/2) · [기기 이슈](https://github.com/yum-sy/basketball-dynasty/issues/3)

2026-12-07 로컬 작업에서 커리어 감독실에 구단 안건과 최근 결정 기록을 추가했다. 실제 사례는 [설계 근거](./CLUB_ISSUE_REFERENCES.md), 30구단 정규시즌 점검은 [검증 기록](./TEST_REPORT.md)에 정리했다. 장기 플레이에서 사건 반복이 어떻게 느껴지는지와 실사용자의 대응 선택 분포는 후속 확인 대상이다.

후속 이야기 5종과 선택을 지나친 경우의 재등장 제한을 추가했다. 36시즌 연속 운영 표본과 한국어·영어 휴대폰 화면에서 다섯 후속 경로를 확인했고 전체 테스트 206개 및 빌드를 통과했다. 수년간 실제 이용자가 체감하는 반복도와 이야기 선택률은 미측정이다.

2026-12-08 로컬에서 전술 반복 보너스와 커리어 결산 동선을 수정하고 시즌 개막 영입 및 레전더리 회복 보상에 선수단 기준 미리보기를 추가했다. 240쌍의 전술 비교와 난이도별 기준선, 휴대폰 검증은 TEST_REPORT.md에 기록했다. 배포 상태는 이 변경을 포함한 main 브랜치의 GitHub Pages 실행 기록에서 확인한다.

2026-12-08 개막 감독실의 선발 공석·즉시 추첨 가능 장수 표시와 레전더리 팀 회복 결산을 로컬에 반영했다. 기존 저장은 결산이 없는 상태로 계속 진행된다. 시즌 영입 일정·코인·필터 효율은 [경제 검토](./CAREER_RECRUITMENT_AUDIT.md)에서 확인한다. 영입 기간 및 비용 변경은 제안 단계다.

커리어는 15경기 결산에서 올스타 휴식기 감독실로 진입한다. 전반기 실제 기록과 선수단 상태로 보강 이유를 제시하고, 추천 필터 추첨 또는 16번째 경기로 이어진다. 일반 머신은 정규시즌 내내 이용 가능하다. 확정된 비용과 확률은 [필터 검증](./FILTER_VALUE.md)을 따른다. 배포 결과는 해당 커밋의 GitHub Pages 실행 기록에서 확인한다.

올스타 감독실 추천에서 구매한 캡슐은 개봉과 재접속 후에도 보강 목표를 보관한다. 설명서의 대표 능력치 자리에 후보와 현재 출전 가능한 로테이션 선수의 같은 능력치를 표시한다. 기존 저장의 일반 미처리 캡슐은 종전 설명서를 사용한다. 배포 결과는 해당 커밋의 GitHub Pages 실행 기록에서 확인한다.
