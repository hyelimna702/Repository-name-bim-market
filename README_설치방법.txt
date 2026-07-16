BIM MARKET V21 — 독립 PWA 설치

구조
Netlify PWA → Netlify Function → Apps Script API → Google Sheets

1. Apps Script 수정
- 현재 Code.gs에서 기존 doGet() 함수만 삭제합니다.
- AppsScript_API_ADDON.gs 내용을 Code.gs 맨 아래에 붙여넣습니다.
- 저장합니다.
- Deploy → Manage deployments → 연필 → New version → Deploy
- 기존 /exec 주소는 유지됩니다.

2. Netlify 환경변수
Netlify 사이트 → Site configuration → Environment variables
아래 값을 추가합니다.

Key:
APPS_SCRIPT_URL

Value:
현재 Apps Script /exec 주소

예:
https://script.google.com/macros/s/AKfy.../exec

3. Netlify 배포
- 이 폴더 전체를 GitHub에 올려 Netlify에 연결하는 방법을 권장합니다.
- 간단 테스트는 Netlify Drop도 가능하지만 Functions가 포함된 사이트는 Git 기반 배포가 더 안정적입니다.

4. 연결 확인
배포 후:
https://네사이트.netlify.app/.netlify/functions/api?action=health

정상 응답:
{"ok":true,"message":"BIM MARKET API 연결 성공"}

5. 앱 설치
아이폰:
Safari → 공유 → 홈 화면에 추가

안드로이드:
Chrome → 메뉴 → 앱 설치

디자인 수정 위치
- 전체 스타일: style.css
- 화면 구조/로고: index.html
- 로고 파일: assets/bim-market-logo.png
- 앱 아이콘: assets/icon-192.png, icon-512.png

현재 포함 기능
- 116~119차
- 시간대별 판매
- 재고/무한재고
- 서비스 처리
- 티셔츠 픽업 주문 한 행 기록
- 주문번호
- 효과음/진동
- PWA 설치
