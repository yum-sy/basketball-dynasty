# Basketball Dynasty 스토어 출시 검토

대상은 웹 버전 fdd00ed707e9d141, Steam Windows판과 App Store iPhone·iPad판이다. macOS와 Steam Deck은 별도 검증 대상으로 둔다. 아래 내용은 기술 제안이며 출시일, 가격, 상업 이용 권리 및 심사 승인은 확정되지 않았다.

## 추천 결정

현행 경기 엔진과 Canvas 중계를 공유하고, Tauri 2로 Windows·iOS 설치형 시제품을 먼저 비교한다. PC와 모바일의 입력·저장·오디오 수명주기는 별도 구현한다. 같은 게임 상태를 두 플랫폼에서 검증할 수 있고 330개 테스트의 대부분을 재사용할 수 있다. Rust와 Swift 연동 비용, Windows의 WebView2 배포 환경은 시험 대상이다. [Tauri 플랫폼](https://v2.tauri.app/start/)과 [WebView 차이](https://v2.tauri.app/reference/webview-versions/) 참고.

| 후보 | 선택할 조건 | 먼저 확인할 위험 |
|---|---|---|
| Tauri 2 공통 | 두 기기에서 앱 복귀와 입력, 소리, 로컬 저장이 안정적일 때 | Windows 첫 오프라인 설치, Steam 오버레이와 iOS 플러그인 |
| Electron PC + Capacitor iOS | PC가 자체 Chromium에 의존하거나 iOS 네이티브 기능 연결이 더 쉬울 때 | 실행 환경 두 벌과 설치 용량, 플랫폼별 업데이트 비용 |
| 네이티브 렌더러 또는 Godot 재구축 | 관전 속도·해상도 최적화 이후에도 실측한 프레임 지연이나 발열이 목표 미달일 때 | 선수 동작 및 음향 동기화, UI 재작성과 기존 저장 호환. 먼저 코트만 교체 비교 |

Electron은 [격리된 실행 환경](https://www.electronjs.org/docs/latest/tutorial/security)을 유지하고 미리 정한 저장·입력 기능만 노출한다. [Capacitor iOS](https://capacitorjs.com/docs/ios)는 WKWebView와 Swift 연결을 지원한다. 앱으로 감싸도 src/ui.js의 관전 중 약 30ms 그리기 제한은 그대로다. 목표 프레임 조정 전후 CPU·배터리·음향 지연을 같은 경기로 측정한다.

## 이번에 확인한 범위

- 배포 산출물 약 4.4MiB. 상대 경로 빌드에서 offline.js 주입을 제외하고 서비스 워커를 막았다. 가상 로컬 주소에 모든 파일을 제공한 뒤 Chrome 1280×720 및 Playwright WebKit 375×667에서 모드별 JSON을 실제 설정 화면으로 불러왔다. 커리어 2Q 8:38 덴버 45–47 디트로이트, 레전더리 2Q 7:53 덴버 42–41 골든스테이트. 양쪽에서 75번째 이벤트 이후 재생 확인. 외부 도메인 요청과 페이지 오류 0건. 실제 앱 서명·설치, WKWebView·WebView2 또는 실기기 테스트는 하지 않았다.
- 현재 Mac에는 Xcode 명령줄 도구만 활성화되어 있고 전체 Xcode 및 Rust 도구를 확인하지 못했다. iOS 빌드 전에 [Xcode 및 Rust 환경](https://v2.tauri.app/start/prerequisites/)과 [Apple 제출 SDK](https://developer.apple.com/support/upcoming-requirements/)를 맞춘다.
- 웹판은 기존 GitHub Pages 업데이트를 유지한다. 설치판은 프로그램과 리소스를 함께 배포하고, 웹 최신 버전 버튼과 서비스 워커를 분리한다. 설치판이 웹 업데이트를 받아 실행 코드를 교체하지 않도록 한다.

## 첫 개발 순서와 통과 기준

1. **데이터 권리 확인과 통합 백업을 병행한다.** src/storage.js의 모드별 현재 및 복구 슬롯, RNG, 미수령 보상, 저장 세대와 콘텐츠 프로필을 유지한다. src/roster-desk.js의 관심 선수와 전술 3슬롯, 언어·음량·관전 설정, 경기 위치·클러치 정지 이력, 캡슐 표시 상태를 허용 목록으로 묶는다. 게임 진행과 기기별 환경 설정은 구분한다. 기존 JSON도 계속 읽는다. 앱은 브라우저 저장소를 자동 인식한다고 가정하지 않는다.
2. **저장 실패를 먼저 시험한다.** 가져오기 전 양쪽 팀·시즌·점수·미수령 보상을 비교하고 기존 파일을 백업한다. 검증 후 한 번에 교체하며, 실패 시 원상 복구한다. 기기 간 충돌 시 시간만으로 덮어쓰거나 두 RNG를 합치지 않는다. 경기 도중 종료, 가챠 직후 강제 종료, 용량 부족, 100시즌 파일, 구버전 복구, 두 계정의 같은 PC 사용까지 검사한다. 반복 저장은 파일 또는 트랜잭션 DB를 이용한다. [Capacitor Preferences 제한](https://capacitorjs.com/docs/apis/preferences) 참고.
3. **공통 시제품은 한 경기와 한 번의 보상까지 만든다.** 네트워크 없이 대문→모드→이어하기→작전타임→보상→종료→재시작. DEN 커리어 시드 21 마지막 6개 공격 및 레전더리 31 마지막 5개 공격을 표시하고 동일 초기 조건에서 92–98과 122–121을 재현한다. 커리어는 assemble로 선수단을 구성한 테스트 조건이다. 훈련·가챠 보상 중복은 허용하지 않는다.
4. **Windows를 첫 외부 시험 대상으로 추천한다.** 감독실에 로테이션과 대진, 중계 옆에 작전 결과와 교체 후보를 함께 보인다. 창 크기·전체화면·글자 크기, 스페이스 일시정지, 키보드 및 패드만으로 모든 화면 왕복을 확인한다. Steam Cloud에는 계정별 진행 파일만 연결하고 앱이 닫힐 때 저장을 마친다. [Steam Auto-Cloud](https://partner.steamgames.com/doc/features/cloud)는 실행·종료 시 지정 파일을 동기화한다. iOS와의 자동 동기화는 별도 기능이다. [Deck 검증](https://partner.steamgames.com/doc/steamhardware/compat)은 1280×800에서 조작 기호·텍스트·입력까지 따로 진행한다.
5. **iOS 기술 검증은 Windows 출시 전에 병행한다.** 작은 iPhone·iPad에서 안전 영역, 전화·이어폰 전환, 화면 잠금과 복귀, 기기 회전, 파일 공유, 선택형 햅틱, 20분 연속 관전 발열을 시험한다. 후보 경험은 캡슐 개봉 햅틱, 경기 결산 이미지 공유, 앱 복귀 시 마지막 공격부터 재개다. TestFlight 전에 데이터 수집·연령 문답을 실제 구현과 대조한다.

## 출시 전 해결할 항목

- 공개판에도 src/legend-rosters.js가 data/legend-rosters.json의 이름 4,993항목과 선수 카드 28,753건을 참조한다. 로컬 역사 프로필 차단만으로는 상업판에서 제외되지 않는다. 실명·초상·구단 표식·원자료 및 파생 데이터의 이용 범위, 폰트 고지, 음악·대문 이미지 출처를 확인한다. 확인되지 않은 콘텐츠는 별도 가상 리그 빌드로 교체하고 선수 ID·잠재력·수상 기록·미수령 카드 매핑을 시험한다. 웹판도 동일하게 재점검한다. [Steam 배포 요건](https://partner.steamgames.com/doc/gettingstarted/onboarding) 및 [Apple 5.2](https://developer.apple.com/app-store/review/guidelines/#intellectual-property) 참고.
- 첫 출시 모델은 일회 구매와 플레이로만 얻는 코인을 제안한다. 기존 무료 웹판과 유료판 차이는 PC 조작·저장 복구·오프라인 설치와 앱 전용 편의 기능으로 먼저 검증한다. iOS에서 유료 랜덤 아이템을 도입할 경우 구매 전 확률 공개와 결제 요건을 검토한다. 무료 추첨도 [연령 등급 설문](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)에 맞게 작성한다. [Apple 심사 지침 2.5.2·3.1.1·4.2](https://developer.apple.com/app-store/review/guidelines/)에 따라 설치 패키지, 구매 방식, 앱 고유 기능을 준비한다.
- [Steam Direct](https://partner.steamgames.com/steamdirect)는 제품당 미화 100달러. 첫 출시 일정은 수수료 납부 후 대기 21일, 출시 예정 페이지 공개 최소 2주, 신원·세금 확인 및 빌드 검토를 별도 조건으로 관리한다. [콘텐츠 설문](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)에 플레이어가 접하는 AI 제작 보조 콘텐츠의 실제 사용 범위를 정리한다. [Apple Developer Program](https://developer.apple.com/programs/whats-included/)은 연 99달러 또는 현지 통화 기준이다. 두 스토어 계정 등록·결제·제출은 이번 검토에 포함하지 않았다.
