# orbit-01 공통 시작본 검산 · 2026-12-24 KST

연구 기준 40b6610a93f1c115de84303bc5b9d975a455e6ec → [시작본 후보 2b5edaec98ec0768c7c0e68733d37aa8ae3d5be7](https://github.com/hibi89/IL-LABS-Design-Research/tree/2b5edaec98ec0768c7c0e68733d37aa8ae3d5be7/starter). P5용 최종 동결은 보류한다. 제품 7화면 중 P01·P03·P05만 대상으로 했다.

## 실행과 재현

Linux 연구 폴더에서 Node 24.24.0으로 [실행법](../../starter/README.md)을 따랐다. 기존 ORBIT 실행본과 Windows 드라이브는 이 작업 환경에 없었다. 원격 커밋의 starter 9파일을 별도 빈 폴더에 다시 받아 원본과 일치함을 대조하고 아래 세 명령을 재실행했다.

|검사|초회 및 원격 재현|
|---|---|
|node verify.mjs|PASS · UTF-8 LF 기준 8개 파일 SHA-256|
|node build.mjs|PASS · 빈 HTML과 모듈의 정적 복사, 구문 검사, Node 모듈 로드|
|node --test check.test.mjs|PASS 6/6 · 집계, 그래프·유일성, 대기 배분, 결정·중복·취소·반려·복구, 만료 경계·순서, 모의 호스트 경로·테마·격리|

비용 428652센트, 예산 6000 USD, 처리량 12847, 표시 성공률 98.7%, 12개 상태 8/2/1/1, 두 대기 에이전트에 7건을 확인했다. 완료 단계만 병목 대상으로 삼았다. 과제 4개의 유일성과 지정 승인 1회 반영을 별도 로컬 검사했다. 정답표와 지정 문항은 Git 밖 임시 보관이며 세션 소멸 전 보존 여부를 확인해야 한다. 공개본에는 합성 입력과 일반 검사만 포함한다.

source.lock.json SHA-256은 1ef44c1a8efc104e67da797699227b9fa0baed9639e62542df3313f42777906f. 외부 의존성이 없는 실행부의 소스 잠금이다. npm 전이 의존성 잠금 및 Vite 빌드는 NOT_RUN. Playwright Python 1.62.0의 Chromium 실행 파일이 없었고 시스템 실행기도 실제 바이너리를 찾지 못했다. 브라우저·Windows·실기기 검증 NOT_RUN. 자체 검산이며 독립 판정은 없다.

## P1·P2 잔여

Product Studio main a8520228ffa1497cfb9c94b3a9b1a265a74fb429 재확인. standards/README.md 및 standards/scene-review.md blob은 각각 5fd1f2006b4010fcf7a65906bd6e981f8a585e38, 11891ce2fb404be5639ef5b3709a19ce253aae19다. 기존 P1 인용판과 일치한다. Windows 로컬판과 종료 조건 대조는 미결이다. 외부 5종 설치·통신·제거 실증은 미실행이다. 2종 축소 적용 없음.

## 공통 개발 의존성 후보

다음은 upstream package.json의 선언만 대조한 조합이다. 실제 설치나 채택은 하지 않았다.

- [Vite 7.1.2](https://github.com/vitejs/vite/blob/v7.1.2/packages/vite/package.json)의 Node 조건과 [Tailwind Vite 4.1.12](https://github.com/tailwindlabs/tailwindcss/blob/v4.1.12/packages/@tailwindcss-vite/package.json)의 Vite 범위가 부합한다. [TypeScript 5.8.3](https://github.com/microsoft/TypeScript/blob/v5.8.3/package.json), [Playwright 1.55.0](https://github.com/microsoft/playwright/blob/v1.55.0/packages/playwright/package.json)도 Node 조건을 만족한다.
- [Recharts 3.1.2](https://github.com/recharts/recharts/blob/v3.1.2/package.json), [React Flow 12.8.4](https://github.com/xyflow/xyflow/blob/@xyflow/react@12.8.4/packages/react/package.json), [Motion 12.23.12](https://github.com/motiondivision/motion/blob/v12.23.12/packages/motion/package.json) 선언상 React 19 계열이 겹친다. React 원본 조회 오류로 정확한 패치와 react-dom, react-is, 타입 패키지, 전이 의존성은 미확정이다.

다음은 승인된 격리 환경에서 공통 의존성의 안전한 버전을 재확인하고 잠금·빌드·브라우저 검사를 진행하는 일이다. 현재 환경의 허용 네트워크에 npm 레지스트리는 없다. P4 선택·예산, P5 제작, P6 이후 검수는 시작하지 않았다.
