# 다음 개발 세션

통합 브랜치는 feature/offline-shell, 공개 배포 브랜치는 main이다. 로컬 저장소와 GitHub의 커밋을 git status -sb 및 git log -1로 대조한다. 최초 플레이테스트 변경과 검사 기록은 PR #4에 있다.

1. AGENTS.md, GAME_DESIGN.md, DECISIONS.md, IMPLEMENTATION_STATUS.md를 확인한다.
2. npm ci와 npm run check를 실행한다. 브라우저 흐름은 node scripts/browser-smoke.js로 검증한다. 역사적 데이터 경로는 DATA_SOURCES.md의 로컬 설치 절차를 사용한다.
3. 출처 및 권리(#1), 시즌·경제 밸런스(#2), 실기기(#3) 이슈를 확인한다. 에이전트의 대화 내용 없이 저장소를 기준으로 작업한다.
4. 추첨/경기/세이브 스키마를 변경하면 재현 시드, 테스트 출력 및 마이그레이션 영향을 남긴다. 저장 실패 시 UI가 미저장 결과를 확정하지 않아야 한다.
5. 우선순위는 실제 플레이에서의 타워 보상 및 장기 경제, 실기기 검증, 업적·이벤트 확장이다. 실제 완료한 결과만 TEST_REPORT.md에 추가한다.
