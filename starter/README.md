# ORBIT 공통 실행부

Node 24.24.0에서 이 폴더를 기준으로 실행한다.

```powershell
node verify.mjs
node build.mjs
node --test check.test.mjs
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

마지막 명령은 Python 3.11이 있는 경우 사용한다. http://127.0.0.1:4173/ 에서 빈 main이 정상이다. Ctrl+C로 종료한다. verify는 제작 전 원본 대조에 사용한다. build는 정적 파일 4개만 복사한다. 의존성 설치는 없다.

- 시작은 한국어, 2026-12-24 10:00 KST, 밝은 테마, #/overview. #/runs/R-204와 #/approvals를 지원한다. 외부 연결은 없다.
- window.orbit.read()는 복사본을 반환한다. navigate(path)는 #을 제외한 경로, toggle()은 테마, reset()은 전체 초기화다. orbit-change 이벤트의 detail로 새 상태를 읽는다. 새로고침 시 데이터가 초기화되고 유효한 URL은 유지된다.
- 비용은 USD 센트, 단계 시간은 ms다. baseline과 에이전트 상태는 최초 스냅샷이다. 현재 대기 건수는 requests에서 pending만 집계한다. 결정은 실제 실행과 구분한다.
- decide(id, status, reason)은 approved, rejected, cancelled를 받는다. rejected에는 공백을 제외한 사유가 필요하다. 검토 창 닫기는 호출하지 않는다. 반환 코드는 ok, missing, closed, expired, invalid, reason이다.
- 시간이 자동으로 흐르지 않는다. advance(ms)로 전진하며 만료 시각부터 처리 불가다. 같은 시각은 입력 순서를 따른다. 초기 캡처는 reset 후 해당 경로와 테마를 선택하고 글꼴 로드와 화면 전환을 마친 뒤 두 프레임을 기다린다.
