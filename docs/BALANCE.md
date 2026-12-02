# 초기 밸런스와 실험

추첨 가격·버전 가중치·필터 비용은 data/balance.js, 연봉·사치세·훈련·포제션 관련 초기값은 src/rules.js 및 src/match.js에 있다. src/match.js의 일부 계수는 설정 파일로 이전할 작업이 남아 있다. 구단 이벤트 수치와 스페셜 머신 활성 주기는 data/events.js와 data/special.js에서 조절한다.

- 기본 비용은 1/2/3코인(일반/확률 강화/구단)이다. 일치한 구매 필터마다 2.5배를 곱한다. 정규화 후 정체성 합계가 50%를 넘으면 다른 후보에 질량을 재배분한다. 보장 슬롯은 대상 버전 안에서 다시 계산한다.
- 코인·운영 자금은 별도 자원이다. 초깃값 100코인·150 M, 캡 150 M으로 시작한다. 180 M 선수단의 누진 사치세는 60 M이다.
- 최초 역사적 경기 1,000회에서 평균 득점 96.58, 자유투 시도 13.26, 야투 시도 79.07이었다. 2020–21시즌 원자료의 팀당 평균은 112.1점, 자유투 시도 21.8, 야투 시도 88.4였다. 포제션 시간과 파울·블록 발생률을 조정했다. 결과는 TEST_REPORT.md에 기록한다.
- 한 가지 자동 운영 전략은 전체 사용자 전략을 대표하지 않는다. 시즌 공급량, 후보별 비용 분위수, 타워 승률은 전략별로 따로 측정한다.

## 재현

```sh
node scripts/data_sim.js
node --import ./scripts/local-profile.js scripts/data_sim.js
node scripts/odds.js orig-0
node --import ./scripts/local-profile.js scripts/matches.js 100000
node scripts/seasons.js career 1 100
node scripts/seasons.js legendary 100 1
```

대규모 시즌 샘플은 GitHub Actions의 Season balance sample 워크플로에서 독립 시드를 분할 실행한다.
