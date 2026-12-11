"""Prueba de red completa y local del aula (C25).

Servidor del aula: `wrangler dev --local --port 4180` (puerto permitido por la CSP del juego) (Worker + D1 + Durable Objects en la máquina).
Juego: servidor estático local. Ninguna solicitud sale de 127.0.0.1.

Recorrido: la docente crea un grupo con nombres, cuatro estudiantes entran por el enlace
eligiendo su número de lista, la docente abre una carrera de cuatro en la sala del aula y
las cuatro personas la terminan. Se verifica que ningún nombre viaje al servidor.

Uso: QA_APP=http://127.0.0.1:8768/ QA_AULA=http://127.0.0.1:4180 python3 tools/qa-red/aula-local.py OUT_DIR
"""
import json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = os.environ.get("QA_APP", "http://127.0.0.1:8768/")
AULA = os.environ.get("QA_AULA", "http://127.0.0.1:4180")
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa-red")
OUT.mkdir(parents=True, exist_ok=True)
NAMES = ["Ana", "Beto", "Carla", "Daniel"]
log, failures = [], []


def check(ok, what):
    log.append(("OK " if ok else "FALLA ") + what)
    if not ok:
        failures.append(what)


def watch(page, who):
    def on_request(req):
        if not req.url.startswith("http://127.0.0.1"):
            return
        body = req.post_data or ""
        if req.url.startswith(AULA):
            for n in NAMES:
                if re.search(r"\b" + n + r"\b", body) or n in req.url:
                    failures.append(f"{who}: el nombre {n} viajó en {req.method} {req.url}")
            log.append(f"  {who} → {req.method} {req.url.replace(AULA, '')} {len(body)} B")
    page.on("request", on_request)
    page.on("websocket", lambda ws: log.append(f"  {who} ⇄ websocket {ws.url.replace(AULA.replace('http', 'ws'), '')}"))
    page.on("pageerror", lambda e: failures.append(f"{who}: error JS {e}"))


def block_external(context):
    context.route(re.compile(r"^(?!http://127\.0\.0\.1|ws://127\.0\.0\.1|data:|blob:).*"), lambda r: r.abort())


def accept_terms(page):
    page.wait_for_selector("[data-terms-check]", timeout=15000)
    page.check("[data-terms-check]")
    page.click("[data-notice-close]")


def solve(prompt):
    prompt = re.sub(r"^Reto \d+/8:\s*", "", prompt)  # «Reto 1/8: 3 × 2»: el «8:» no es una división
    m = re.search(r"(\d+)\s*([+\-−×x÷:])\s*(\d+)", prompt)
    if not m:
        return None
    a, op, b = int(m.group(1)), m.group(2), int(m.group(3))
    return {"+": a + b, "-": a - b, "−": a - b, "×": a * b, "x": a * b, "÷": a // b if b else None, ":": a // b if b else None}[op]


def main():
    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        # 1. La docente crea el grupo.
        # La CSP del juego no permite evaluar cadenas: se evita wait_for_function.
        tctx = browser.new_context(viewport={"width": 1280, "height": 690})
        block_external(tctx)
        teacher = tctx.new_page(); watch(teacher, "docente")
        teacher.goto(APP + "index.html#aula"); accept_terms(teacher)
        teacher.wait_for_selector("#group-create", timeout=15000)
        teacher.fill("#group-create [name=name]", "Prueba C25 · red local")
        teacher.fill("#group-create [name=students]", "\n".join(NAMES))
        teacher.click("#group-create details.aula-server summary")
        teacher.fill("#group-create [name=endpoint]", AULA)
        teacher.click("#group-create button.primary")
        teacher.wait_for_selector("#group-copy", timeout=20000)
        link = teacher.get_attribute("#group-copy", "data-link")
        check("#g=" in link, f"enlace del grupo generado ({link.split('#')[1][:14]}…)")
        teacher.screenshot(path=str(OUT / "01-docente-grupo.png"), full_page=True)

        # 2. Cuatro estudiantes entran por el enlace y eligen su número.
        kids = []
        for i in range(1, 5):
            ctx = browser.new_context(viewport={"width": 360, "height": 740}, is_mobile=True, has_touch=True)
            block_external(ctx)
            pg = ctx.new_page(); watch(pg, f"est{i}")
            pg.goto(link); accept_terms(pg)
            pg.wait_for_selector("text=¿Cuál es tu número de lista?", timeout=20000)
            if i == 1:
                pg.screenshot(path=str(OUT / "02-estudiante-numeros.png"), full_page=True)
                body = pg.inner_text("main")
                check(not any(n in body for n in NAMES), "la pantalla del estudiante no muestra nombres")
            pg.click(f".who-name:has-text('{i}') >> nth=0")
            pg.click("#who-yes")
            pg.wait_for_url(re.compile(r"#explorar$"), timeout=20000)
            kids.append((ctx, pg))
        check(True, "cuatro estudiantes entraron eligiendo su número")

        # 3. La docente ve a los cuatro, con nombres sólo en su dispositivo.
        teacher.goto(APP + "index.html#aula")
        teacher.wait_for_selector(".aula-roster", timeout=20000)
        for _ in range(10):
            if teacher.locator("text=Ya entró").count() >= 4:
                break
            teacher.reload(); teacher.wait_for_selector(".aula-roster", timeout=20000); time.sleep(1)
        check(teacher.locator("text=Ya entró").count() >= 4, "la docente ve 4 «Ya entró»")
        values = [teacher.locator(f"[data-group-name='{i}']").input_value() for i in range(1, 5)]
        check(values == NAMES, f"los nombres aparecen sólo en el dispositivo docente: {values}")
        teacher.screenshot(path=str(OUT / "03-docente-lista.png"), full_page=True)

        # 4. Carrera de cuatro en la sala del aula.
        teacher.goto(APP + "juntos.html")
        try:
            accept_terms(teacher)
        except Exception:
            pass
        teacher.click("#cloud-open")
        teacher.wait_for_selector("#cloud-create-form", timeout=20000)
        teacher.select_option("#cloud-create-form [name=mode]", "race")
        teacher.select_option("#cloud-create-form [name=trail]", "multi")
        log.append("  modo elegido: " + teacher.eval_on_selector("#cloud-create-form [name=mode]", "e => e.value"))
        teacher.click("#cloud-create-form button[type=submit]")
        time.sleep(2)
        teacher.screenshot(path=str(OUT / "04-docente-sala.png"), full_page=True)
        for i, (ctx, pg) in enumerate(kids, 1):
            pg.goto(APP + "juntos.html")
            pg.click("#cloud-open")
            pg.wait_for_selector("#cloud-enter, #cloud-discover", timeout=20000)
            if not pg.locator("#cloud-enter").count():
                pg.click("#cloud-discover"); pg.wait_for_selector("#cloud-enter", timeout=20000)
            pg.click("#cloud-enter")
            pg.wait_for_selector("#cloud-ready", timeout=20000)
            pg.click("#cloud-ready")
        kids[0][1].screenshot(path=str(OUT / "05-estudiante-listo.png"), full_page=True)
        answered = [0, 0, 0, 0]
        deadline = time.time() + 240
        while time.time() < deadline and min(answered) < 8:
            for k, (ctx, pg) in enumerate(kids):
                if answered[k] >= 8:
                    continue
                title = pg.locator("#cloud-question-title")
                if not title.count():
                    continue
                text = title.inner_text()
                m = re.match(r"Reto (\d+)/8", text)
                n = int(m.group(1)) if m else 0
                if n < answered[k] or (n == answered[k] and not pg.locator("text=Esa opción no resuelve el reto").count()):
                    continue
                want = solve(text)
                buttons = pg.locator("[data-cloud-choice]:not([disabled])")
                choice = None
                for j in range(buttons.count()):
                    label = buttons.nth(j).get_attribute("aria-label") or ""
                    if want is not None and label.endswith(": " + str(want)):
                        choice = buttons.nth(j); break
                if choice is None and buttons.count():
                    choice = buttons.nth(0)
                if choice is not None:
                    choice.click(); answered[k] = n
            time.sleep(0.6)
        check(min(answered) >= 8, f"las cuatro personas respondieron los 8 retos: {answered}")
        time.sleep(3)
        for k, (ctx, pg) in enumerate(kids):
            pg.screenshot(path=str(OUT / f"06-estudiante{k + 1}-final.png"), full_page=True)
        teacher.click("#cloud-teacher-refresh") if teacher.locator("#cloud-teacher-refresh").count() else None
        time.sleep(2)
        teacher.screenshot(path=str(OUT / "07-docente-resultados.png"), full_page=True)
        heads = teacher.locator(".cloud-record h3").all_inner_texts()
        check(len(heads) == 4 and all(re.match(r"\d\. (Ana|Beto|Carla|Daniel) · ", h) for h in heads), f"el informe de la sala nombra a cada estudiante con la llave local: {heads}")
        browser.close()
    log.append(f"Duración: {time.time() - t0:.0f} s")
    (OUT / "registro.txt").write_text("\n".join(log + ["", "FALLAS:"] + failures) + "\n", encoding="utf-8")
    print("\n".join(log[-40:]))
    print("FALLAS:", failures or "ninguna")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
