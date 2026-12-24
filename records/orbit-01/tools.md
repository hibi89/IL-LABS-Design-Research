# P2 · 2026-12-24 KST
각 링크는 조사 시점의 LICENSE 원문이다. 채택 버전은 아직 확정하지 않았다.
- [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/96cb393334889490f551333ebbc0257852df712e/LICENSE) MIT. 디자인 시스템·색·서체 후보. 프로젝트 내부 자료만 검토하고 전역 설치 제외.
- [MengTo/Skills](https://github.com/MengTo/Skills/blob/e822e1e038c94172ed35ecf986c81249795bb7a8/LICENSE) MIT. UI 연출 후보. 실제 적용할 개별 스킬과 동봉 자산 권리 확인 필요.
- [Jakubantalik/transitions.dev](https://github.com/Jakubantalik/transitions.dev/blob/b5a62e101c4dab56a63be5fd7839378131ebbeb7/LICENSE) 전환 및 스킬은 상용 프로젝트 사용 가능, 경쟁 라이브러리 재배포 제한. 도구 MIT. Pro 및 원격 기능 제외.
- [TN0123/one-shot-ui](https://github.com/TN0123/one-shot-ui/blob/b3f90a72d241d971f47b45089a70b1c53d09c1c5/LICENSE) MIT. 이미지 차이 측정. 로컬 stdio 모드 후보. 외부 시안 대조는 E에 한정하고 C/D는 자체 화면만 사용.
- [clipy-recorder/clipy](https://github.com/clipy-recorder/clipy/blob/6d561273d578b33c878893325399f205b31d8c5a/LICENSE) Apache-2.0. Windows 지원 녹화 후보. 유료 플랜·녹화 중 업로드 경로가 있어 제외 권고. 대안은 공통 로컬 브라우저 녹화.
각 후보의 Windows 실제 실행, 설치 시 외부 전송, 격리·제거 시험, 추가 비용 및 제3자 에셋 권리는 미검증. 고지 보존, 전역 설정 불변, 임시 폴더 폐기 및 잔여 파일 확인을 채택 조건으로 둔다. 검증 전 C/D/E 도구 묶음 고정 금지.

## 2차 원문 점검 · 2026-12-24 KST

|후보와 고정 소스|실험에 적용할 범위와 보류 근거|
|---|---|
|UI UX Pro Max [src/ui-ux-pro-max/scripts/search.py](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/96cb393334889490f551333ebbc0257852df712e/src/ui-ux-pro-max/scripts/search.py)|Python 3의 검색 스크립트와 내부 데이터만 후보로 둔다. --offline은 번들 설치 호환 옵션이며 네트워크 차단 증거가 아니다. --persist는 프로젝트 안에 MASTER.md를 기록한다. --force, --persist, --preview 없이 표준 출력만 수집하고 전역 CLI 설치는 피한다.|
|MengTo [agent-skills/web-design/project-scan-ui/SKILL.md](https://github.com/MengTo/Skills/blob/e822e1e038c94172ed35ecf986c81249795bb7a8/agent-skills/web-design/project-scan-ui/SKILL.md)|검토한 항목은 Three.js 피사체와 연동한 광학 스캔 연출이다. 관제업무 자체와 무관한 장면을 도입하면 비교가 왜곡될 수 있다. 전체 묶음 자동 적용은 보류한다.|
|Transitions [skills/transitions-dev/SKILL.md](https://github.com/Jakubantalik/transitions.dev/blob/b5a62e101c4dab56a63be5fd7839378131ebbeb7/skills/transitions-dev/SKILL.md)|무료 로컬 CSS 참고와 동작 줄이기 규칙만 후보. 문서 수치가 다르므로 목록 수 대신 고정된 파일과 사용한 부분을 기록한다. Refine 중계, LLM 옵션, Pro 로그인은 제외한다.|
|one-shot-ui [package.json](https://github.com/TN0123/one-shot-ui/blob/b3f90a72d241d971f47b45089a70b1c53d09c1c5/package.json)|0.12.0, Node 18 이상. 로컬 이미지 비교 전용을 권고한다. stdio의 무통신 설명을 원격 URL 캡처·패키지 다운로드까지 확대 해석하지 않는다. 자동 수정 반복은 C군 조건을 바꾸므로 금지한다.|
|Clipy [packages/capture/src/index.ts](https://github.com/clipy-recorder/clipy/blob/6d561273d578b33c878893325399f205b31d8c5a/packages/capture/src/index.ts)|Windows ffmpeg 캡처를 지원한다. README에 Node 18.17 이상 및 doctor --local, record --local이 명시돼 있다. 공유 모드와 구분한다. 마이크·화면 범위 및 전송 여부를 실증하기 전에는 이번 제작군에서 제외하고 P6 공통 브라우저 기록으로 대체하는 안을 권고한다.|

권고안은 UI UX Pro Max 검색 + Transitions 로컬 참고를 공통 외부 변수로 하며 나머지 세 도구의 효과는 주장하지 않는다. 원안 5종과 다른 축소 제안이므로 승인 전 적용하지 않는다. E의 별도 대조로 도구 수가 늘어나지 않게 한다.
실행 전 동일한 빈 폴더에서 변경 전후 파일 목록, 전역 경로 불변, 외부 요청, 설치 경로와 제거 후 잔여물을 비교한다. 전송이나 전역 변경이 필요한 항목은 중단하고 나머지 후보만 별도로 검증한다. 이 기록은 정적 조사로 런타임 통신 검사·제거 시험을 대체하지 않는다.
