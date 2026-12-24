"""Exercise synthetic ballots in ephemeral directories only."""
import json, tempfile, threading, subprocess, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from jury import serve
from seal import seal

def exercise(browser,mode):
    with tempfile.TemporaryDirectory() as tmp:
        private=Path(tmp)/"fixture"
        media=Path(tmp)/"media"
        subprocess.run(["node",str(Path(__file__).with_name("orbit.mjs")),"init",str(private),mode],check=True)
        plan=json.loads((private/"owner-only.json").read_text())
        for page in plan["sheets"]:
            exercise_page(browser,mode,private,media/page,plan,page)

def exercise_page(browser,mode,private,media,plan,page):
    base=plan["sheets"][page]["user"]
    prompts={x["task"]:"가상 문항" for x in base["tasks"]}
    (private/(page+".prompts.json")).write_text(json.dumps(prompts))
    for i in base["presentation"]:
        d=media/i
        (d/"app").mkdir(parents=True)
        (d/"app"/"index.html").write_text("<title>Fixture</title>ready")
        (d/"cover.png").write_bytes(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="))
        for key in [str(w)+'-'+theme+'-'+code for code in page.split('-') for w in [390,1440] for theme in ['light','dark']]:
            (d/(key+'.png')).write_bytes((d/'cover.png').read_bytes())
    srv=serve(private,media,page,0)
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    p=browser.new_page()
    p.set_default_timeout(3000)
    p.on("pageerror",lambda e:print(e))
    p.on("dialog",lambda d:d.accept())
    def choose(selector):
        with p.expect_response(lambda r:r.request.method=="POST") as response:
            p.locator(selector).first.click()
        assert response.value.status==200
        p.wait_for_function("!busy")
    try:
        url="http://127.0.0.1:%d/"%srv.server_port
        p.goto(url)
        assert p.request.get(url+"owner-only.json").status==404
        assert p.request.post(url+"lock",data={}).status==403
        for n in range(len(base["presentation"])):
            choose("article:not(.selected) .primary")
            if n==0:
                p.reload()
                p.locator("article.selected").wait_for()
        p.get_by_text("12개 화면" if mode=="heat" else "4개 화면").first.click()
        p.locator("dialog").get_by_text("모바일").click()
        p.locator("dialog").get_by_text("어둡게").click()
        p.locator("dialog").get_by_text({"P04":"비용 분석","P06":"장애와 복구"}.get(page,"승인 센터")).click()
        assert p.locator("dialog img").get_attribute("src").endswith("390-dark-"+page.split("-")[-1]+".png")
        p.locator("dialog").get_by_text("닫기").click()
        for _ in base["pairs"]:choose("footer button")
        for index,task in enumerate(base["tasks"]):
            if mode=="heat" and index==13:
                choose(".actions-short button")
                p.reload()
                p.get_by_text("과제 이어하기").wait_for()
                choose("button[onclick='resumeTasks()']")
                assert "14 / 40" in p.locator("#step").inner_text()
                choose(".actions-short button")
                break
            p.locator(".actions button").first.click()
            p.get_by_text("시간 멈추기").wait_for()
            assert p.frames[-1].evaluate("innerWidth")== (390 if task["device"]=="mobile" else 1440)
            assert p.frames[-1].evaluate("location.hash")=={"P04":"#/costs","P06":"#/incidents/INC-24"}.get(page,"")
            p.get_by_text("시간 멈추기").click()
            p.locator("input").fill("0")
            choose(".actions .primary")
        choose("footer button")
        choose("footer .primary")
        p.reload()
        p.locator("h1").filter(has_text="확정했습니다").wait_for()
        assert json.loads((private/(page+".locked.json")).read_text(encoding="utf-8"))["purchase"]=="none"
        if mode=="heat":
            rows=json.loads((private/(page+".locked.json")).read_text(encoding="utf-8"))["tasks"]
            assert all(t["success"] is True for t in rows[:13])
            assert all(t["success"]=="skipped" and t["seconds"] is None and t["misclicks"] is None for t in rows[13:])
        def run_grade():
            return subprocess.run(["node",str(Path(__file__).with_name("orbit.mjs")),"grade",str(private)],capture_output=True)
        assert run_grade().returncode!=0
        for role in ("tech","visual"):
            ballot=plan["sheets"][page][role]
            ballot["reviewer"]=role+"-fixture"
            for row in ballot["scores"]:row.update(score=row["max"],evidence="fixture")
            for row in ballot.get("checks",[]):row.update(passed=True,evidence="fixture")
            submission=private/(role+".json")
            submission.write_text(json.dumps(ballot))
            seal(private,submission,page,role)
        target=private/(page+"-tech.json")
        data=target.read_bytes()
        target.write_bytes(data+b" ")
        assert run_grade().returncode!=0
        target.write_bytes(data)
        if page=="P04":
            assert run_grade().returncode!=0
            print(mode,page,"first page only, grading withheld")
            return
        assert run_grade().returncode==0
        subprocess.run(["node",str(Path(__file__).with_name("summary.mjs")),str(private)],check=True)
        summary=json.loads((private/"summary.json").read_text())
        assert set(summary)==set(plan["sheets"])
        assert all(len(v["designOrder"])==len(base["presentation"]) for v in summary.values())
        print(mode,len(base["pairs"]),len(base["tasks"]),"saved, resumed and locked")
    finally:
        p.close()
        srv.shutdown()
        srv.server_close()
if __name__=="__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="msedge")
        for m in ("duel","final","heat"):exercise(b,m)
        b.close()
