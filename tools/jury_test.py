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
        page=next(iter(plan["sheets"]))
        base=plan["sheets"][page]["user"]
        prompts={x["task"]:"가상 문항" for x in base["tasks"]}
        (private/(page+".prompts.json")).write_text(json.dumps(prompts))
        for i in base["presentation"]:
            d=media/i
            (d/"app").mkdir(parents=True)
            (d/"app"/"index.html").write_text("<title>Fixture</title>ready")
            (d/"cover.png").write_bytes(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="))
            for key in ['1440-light-P01','390-light-P01','390-dark-P01','390-dark-P05']:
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
            p.get_by_text("12개 화면").first.click()
            p.locator("dialog").get_by_text("모바일").click()
            p.locator("dialog").get_by_text("어둡게").click()
            p.locator("dialog").get_by_text("승인 센터").click()
            assert p.locator("dialog img").get_attribute("src").endswith("390-dark-P05.png")
            p.locator("dialog").get_by_text("닫기").click()
            for _ in base["pairs"]:choose("footer button")
            for task in base["tasks"]:
                p.locator(".actions button").first.click()
                p.get_by_text("시간 멈추기").wait_for()
                assert p.frames[-1].evaluate("innerWidth")== (390 if task["device"]=="mobile" else 1440)
                p.get_by_text("시간 멈추기").click()
                p.locator("input").fill("0")
                choose(".actions .primary")
            choose("footer button")
            choose("footer .primary")
            p.reload()
            p.locator("h1").filter(has_text="확정했습니다").wait_for()
            assert json.loads((private/(page+".locked.json")).read_text(encoding="utf-8"))["purchase"]=="none"
            if mode=="heat":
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
                assert run_grade().returncode==0
                subprocess.run(["node",str(Path(__file__).with_name("summary.mjs")),str(private)],check=True)
                assert len(json.loads((private/"summary.json").read_text()) [page]["designOrder"])==5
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
