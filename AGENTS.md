# Basketball Dynasty 개발 지침

원본 기획은 docs/GAME_DESIGN.md, 결정은 docs/DECISIONS.md, 진행 상황은 docs/HANDOFF.md와 docs/IMPLEMENTATION_STATUS.md에서 확인한다. git 상태와 열린 이슈, PR을 먼저 살핀다.

- 감독 시뮬레이션, 두 모드의 자원 분리, 추첨 규칙 등 명세 79장의 확정 규칙을 유지한다. 밸런스 변경은 근거 및 결과를 남긴다.
- 경기 및 추첨 코어는 DOM과 분리한다. RNG 상태와 미처리 보상을 저장한다. 기존 형식에 영향을 주면 저장 마이그레이션을 준비한다.
- 설치는 npm ci, 개발은 npm run dev, 전체 검사는 npm run check, 빌드는 npm run build다.
- 기능별 브랜치/작업 트리로 병렬 개발한다. 통합 담당자 포함 최대 5명이며 소유 파일을 겹치지 않는다.
- 외부 데이터, 이름, 에셋은 재배포 조건을 확인한 경우에만 공개 빌드에 포함한다. 역사적 데이터 캐시는 .local-data/에 둔다.
- 웹 호스팅은 GitHub Pages를 사용한다. Sites는 사용자의 이전 배포 삭제 요청에 필요한 경우에만 접근한다.
- 종료 시 실제 검증 결과와 미완료 항목을 문서에 기록한다.
