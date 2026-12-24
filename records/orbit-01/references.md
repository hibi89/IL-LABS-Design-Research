# 사전 고정 · 2026-12-24 KST

- 승인된 [자체 참고 시안](concepts.html) 중 01만 E에 전달. 장애 우선, 조밀하고 정렬된 숫자, 밝은 바탕과 짙은 남색, 경고색 분리, 한국어 시스템 고딕, 작업 흐름에서 연결 강조 및 동작 줄이기. 차트 예시 값은 제작에 사용하지 않는다. [선정 기록](concept.json). 예측과 관찰 분리.
- 조건당 30분 이내, 최초 작동본 뒤 수정 최대 2회. E 중간 피드백 포함. 시간 상한 우선. 모델은 동일 환경 기본값을 유지하며 정확한 등급 MODEL_UNVERIFIED, 토큰 UNMEASURED. 타 세션 기록 열람 금지. 폴더·로컬 브랜치·대화 분리, OS 접근 권한까지 격리한 환경은 아니다.
- C/D/E만 [고정 출처](tools.md)의 UI UX Pro Max core.py 검색 결과(style/color/chart 각 2건)와 Transitions 41-focus-ring 로컬 CSS 원칙을 동일하게 사용한다. 감사 훅으로 확인한 검색 출력 및 정적 참고만 전달. 외부 CLI·전역 스킬·설치·전송 기능은 사용하지 않는다.
- npm 로컬 설치 98개, audit 0건. Vite 7.3.8, Node 24.22.3, Edge 159.0.4402.78, 1440×900와 390×844 에뮬레이션, 배율 100%. starter에서 npm ci --ignore-scripts 후 npm run build, 루트에서 node tools/preflight.mjs와 python tools/smoke.py. Vite 공통본 경로·양 테마·상태 검증 성공. 시작본은 starter 트리만 추출한다.
