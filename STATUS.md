# ORBIT 진행 상태

2026-12-24 14:39 KST · 기준 9c76806 · 예선 2개 사본 수정 및 별도 재검수 통과. [근거 및 반복 기준](records/orbit-01/retest.md). 첫 결선 후보 고정, 순차 제작 중. P02·P07 모의 입력의 상태 제어·권한 검사 2건, Edge 두 크기 통과. 화면 구현과 독립 검증은 아직 미실행.

2026-12-24 14:29 KST · 기준 7fd4cf6 · 중간 평가 위임. [예선 판정·결선 고정](records/orbit-01/selection.md). 예선 독립 평가를 집계하고 사용자 미응답은 결측으로 보존했다. 기존 심사 대기 종료. 결선 3방식 순차 제작과 별도 예선 사본 수정 진행 중. 다음은 독립 재검수와 결선 비교다. 이전 인계는 이력이다.

2026-12-24 13:46 KST · 기준 642b5a8 · P7 기존 로컬 사용자 심사 확정 대기. [결선 공통 시작본과 분리 시험](records/orbit-01/final-prep.md) 완료. 실제 결선은 미실행. 기존 심사 폴더에서 잠금 확인 후 [독립 평가 절차](records/orbit-01/independent.md)에 따라 진행.

2026-12-24 13:42 KST · 기준 4bd2698 · P5 5/5, P6 독립 기술 20항목·5판정 및 시각 65항목 확정. [근거와 재개 절차](records/orbit-01/independent.md). P7 사용자 응답 미확정. 새 회차 생성 금지. 기존 로컬 응답 확정 후 grade·summary와 수정본 독립 재검수, 결선으로 이어간다. 아래는 과거 진행 기록이다.

2026-12-24 13:36 KST · 기준 21b7fc4 · P5 5/5 동결. [예선 재현 근거](records/orbit-01/heat.md). P6 60뷰·영상 5개·익명 사본 준비. 기술과 시각 독립 심사 진행, P7 로컬 사용자 심사 개시. 세 응답 확정 전 대응표 비공개. 결선·표준 미결.

2026-12-24 13:13 KST · 기준 69a1019 · P5 최종본 3/5, 4번째 제작 중. 공통본 3f62658 기반 3개를 독립 폴더에서 오프라인 재빌드, 각 6개 공통 검사 및 Edge 12뷰·영상 확인. 조건 노출 방지를 위해 SHA별 대응은 로컬 보관. tools/packet.py 익명 사본 예비 검사 및 tools/summary.mjs 지표 분리, preflight 6+17 통과. P6 독립 판정과 사용자 심사 NOT_RUN. 다음은 남은 제작과 별도 중간 검토.

2026-12-24 12:51 KST · 기준 c092e13. [익명 심사 시험 및 결선 합성 입력](records/orbit-01/review.md) 준비. P5 독립 순차 제작 시작. 다음은 각 최종본 고정 및 익명 재현. 사용자 응답과 독립 판정은 아직 없다.

2026-12-24 12:44 KST · 기준 14a6b38. 추천안 일괄 승인. [사전 고정](records/orbit-01/references.md). P3 npm 잠금·Vite·Edge 확인. P4 방향 01, 30분·수정 2회, 로컬 도구 2종. 다음은 고정 시작본으로 P5 무작위 순차 제작. 독립 검수 NOT_RUN. 아래는 이력.

2026-12-24 KST · 5e443ee64f6d70ab3cc1c21a0d173be6b7c130f4 기준 [Windows 검증 및 최신 판정](records/orbit-01/windows.md). 장면 기준 대조, 정적 Edge PC·모바일 검증, 자체 검사 6+16 통과. 디자인 160과 기술 40 분리, 기술 결함은 보존·수정·재검수. P2 부분 확인. P3 설치 승인 대기 후 프로젝트 잠금·Vite·Edge 재검증. P4 [방향 3종](records/orbit-01/concepts.html)·예산·도구 미확정. P5 0/5, 독립 검수 NOT_RUN. 아래는 이전 기록이다.

## 이전 인계

2026-12-24 KST · 기준 b15f50516a53fa7facd0688028719119e663cbe0 · 사용자 요청으로 기반만 저장한다. 이후 실행은 Windows 로컬 Codex 전담. Linux Node 24.24.0에서 소스 8개 대조, 정적 빌드, 기존 테스트 6/6 및 채점 도구 테스트 12/12 PASS(자체 검사). 환경 점검은 HOLD(종료 2). Windows·Vite·브라우저 검증 미완료. 시안 0/5, 실평가 NOT_RUN. 예산·참고 시안·도구 구성 미확정.

2026-12-24 KST · 기준 b58f27e6b04315cee36f67e46f2722b83f9395f5 · [예선·결선 설계](docs/FINALS.md) 및 [결선 기록 양식](templates/finals.csv) 추가. 결선 NOT_RUN, 표준 미채택. [시작 문서](START_HERE.md)에서 아래 P3 잔여 검증부터 재개한다. P04·P06은 결선, P02·P07은 선정 후 재현용이다.

2026-12-24 KST · 기준 40b6610a93f1c115de84303bc5b9d975a455e6ec → 공통 시작본 2b5edaec98ec0768c7c0e68733d37aa8ae3d5be7. [실행 기록](records/orbit-01/baseline.md). P1 원격 기준 동일, Windows 로컬판 미확인. P2 5종 격리 미검증, 축소 없음. P3 정적 빌드·소스 대조·6/6 자체 검사 원격 재현 PASS. 정답표는 Git 밖에만 둔다. 다음은 프로젝트 한정 의존성 승인 및 접근 가능한 환경에서 잠금·Vite 빌드·브라우저 확인이다. P4 전 보류. 제작 0/5, 독립 검수 NOT_RUN, 점수 UNASSESSED, 모델 MODEL_UNVERIFIED.

## 이전 기록

# ORBIT 연구 상태 · 2026-12-24 KST
기준 main 5b819b63aaeb89a42514f3a6e3f48b1d1404a348 · research/orbit-v1 · orbit-01
- P0 [범위 검산](records/orbit-01/scope.md) 완료. 시간 및 수정 예산 미결.
- P1 [자체 기준](records/orbit-01/own-loop.md) 원문 확인. 로컬 적용판 대조 대기.
- P2 [후보 5종](records/orbit-01/tools.md) 소스와 라이선스 대조. 고정 SHA의 스크립트·스킬·패키지·캡처 모듈 추가 확인. 공통 도구 구성 미확정. 설치·격리 실증 미실행. 각 안 4회 등장 및 과제별 1회 검산 PASS.
- 다음은 [P3 인계](records/orbit-01/P3.md). 전달 및 실행 NOT_RUN. P4~10 미실행. 제작 0/5. MODEL_UNVERIFIED, UNMEASURED, UNASSESSED.
- GitHub public 확인. Codex 전담 전환 및 독립 검수 절차 문서 반영. 로컬 실행 지시 전달 여부는 미확인. 배포·병합 없음.

운영 변경 기준 c044a7dffd991da685bcc9e48db30a8f18a65218. [총괄 세션 시작](START_HERE.md) · [검수 분리](docs/CODEX.md)

## 최초 상태 · 2026-12-24 KST

|구간|상태|다음 확인|
|---|---|---|
|P0 설계 초안|문서 저장|새 방에서 범위·누락·예산 대조|
|P1~P2|NOT_RUN|자체 루프 및 외부 도구 원본 조사|
|P3~P4|NOT_RUN|공통 시작본·데이터·레퍼런스|
|P5~P6|NOT_RUN|제작 0/5, 브라우저 검사 미실행|
|P7~P10|NOT_RUN|채점·재현·채택 미실행|

실험 점수 UNASSESSED · 시간 및 토큰 UNMEASURED · 모델 MODEL_UNVERIFIED. 상품화와 배포 승인 없음. 실행 기록은 templates의 사본으로 시작한다. 최초 기준 SHA는 이 문서가 포함된 초기 설계 커밋을 원격에서 확인한다.

제품 전체 상세설계 초안은 product/에 보존했다. 제품 구현과 인수는 NOT_RUN이다. 기본 실험은 5군 10쌍, 후속 확장은 6군 15쌍이다.
