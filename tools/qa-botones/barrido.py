"""Barrido de controles (C27): pulsa cada botón, enlace, selector y casilla de cada sección.

Responde a una pregunta concreta: ¿hay algún control que no haga nada o que rompa la página?
Cada control se prueba desde un estado limpio (contexto nuevo con el almacenamiento sembrado),
se compara la página antes y después, y se registran errores, diálogos, descargas y ventanas.
Los estados nuevos que aparecen al pulsar (una partida, un panel) se recorren también, hasta
la profundidad indicada.

Uso: QA_APP=http://127.0.0.1:8768/ [QA_AULA=http://127.0.0.1:4180] python3 tools/qa-botones/barrido.py SALIDA [profundidad]
Cada llamada trabaja QA_SECONDS segundos (500 por omisión) y guarda dónde se quedó; repetir la misma
orden continúa el recorrido. QA_SEEDS limita las semillas y QA_TAG nombra el archivo de salida, para
correr dos procesos a la vez sobre la misma carpeta. Informe: tools/qa-botones/informe.py SALIDA.
Sólo servidores locales; las solicitudes externas se bloquean. El aula local necesita en
cloudflare/.dev.vars (ignorado por Git) el origen del juego y límites diarios altos.
"""
import collections, hashlib, json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

APP = os.environ.get("QA_APP", "http://127.0.0.1:8768/")
AULA = os.environ.get("QA_AULA", "")
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
DEPTH = int(sys.argv[2]) if len(sys.argv) > 2 else 2
MAX_STATES = int(os.environ.get("QA_MAX_STATES", "90"))
MAX_CONTROLS = 70
BUDGET = int(os.environ.get("QA_SECONDS", "500"))  # cada llamada se detiene sola y la siguiente continúa
T0 = time.time()
TAG = os.environ.get("QA_TAG", "a")
ROUTES = os.environ.get("QA_ROUTES", "#explorar,#progreso,#docentes,#acerca,#perfiles,#rapido,#taller,#mision,#aula,#grupo").split(",")
PAGES = ["juntos.html", "hojas.html", "terminos.html", "docentes.html", "actualizar.html"]

ENUM = r"""() => {
  // Las marcas de una enumeración anterior se borran: un elemento que sigue en la página
  // (la barra superior, una tarjeta ya oculta) conservaría un número repetido.
  document.querySelectorAll('[data-qa-n]').forEach((el) => el.removeAttribute('data-qa-n'));
  const seen = new Set(), out = [];
  const visible = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[inert]') && !el.closest('[hidden]'); };
  // Con un diálogo modal abierto sólo cuentan sus controles: lo de atrás no se puede tocar.
  const modal = [...document.querySelectorAll('dialog[open]')].find((d) => d.matches(':modal'));
  const all = [...(modal || document).querySelectorAll('button, a[href], summary, select, input, textarea, [role=button], [data-trail], [tabindex="0"]')];
  all.forEach((el, n) => {
    if (seen.has(el) || !visible(el)) return; seen.add(el);
    if (el.matches('[tabindex="0"]') && !el.matches('button,a,summary,select,input,textarea,[role=button]') && !el.onclick) return;
    // Dentro de un <details> cerrado nada se ve, salvo su propio <summary>.
    const holder = el.tagName === 'SUMMARY' ? el.parentElement?.parentElement : el; if (holder && holder.closest('details:not([open])')) return;
    const type = el.tagName === 'INPUT' ? (el.type || 'text') : el.tagName.toLowerCase();
    const label = (el.getAttribute('aria-label') || el.innerText || el.title || el.name || el.id || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 70);
    el.setAttribute('data-qa-n', String(out.length));
    const form = el.closest('form');
    out.push({n: out.length, type, label, id: el.id || '', href: el.getAttribute('href') || '', disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
      invalidForm: !!(form && form.querySelector(':invalid')), submit: el.tagName === 'BUTTON' && (!el.type || el.type === 'submit') && !!form, dialog: !!el.closest('dialog,[role=dialog]')});
  });
  return out;
}"""
SNAP = r"""() => {
  const h = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  const store = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); store[k] = localStorage.getItem(k); }
  const live = [...document.querySelectorAll('[role=status],[aria-live],.feedback,#profile-message')].map(e => e.textContent).join('|');
  return {url: location.href, body: document.body.className, html: h(document.body.innerHTML.replace(/data-qa-n="\d+"/g, '')), len: document.body.innerHTML.length,
    store: h(JSON.stringify(store)), dialogs: document.querySelectorAll('dialog[open],[role=dialog]').length, open: document.querySelectorAll('details[open]').length,
    live: h(live), pressed: h([...document.querySelectorAll('[aria-pressed],[aria-expanded],[aria-selected]')].map(e => e.getAttribute('aria-pressed') + e.getAttribute('aria-expanded') + e.getAttribute('aria-selected')).join('')),
    values: h([...document.querySelectorAll('input,select,textarea')].map(e => e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value).join('|')), scroll: Math.round(scrollY), focus: document.activeElement ? document.activeElement.tagName + '#' + document.activeElement.id : ''};
}"""
STORE = "() => { const s = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); s[k] = localStorage.getItem(k); } return s; }"
norm = lambda s: re.sub(r"\d+", "#", s or "")


def new_page(browser, store, viewport):
    ctx = browser.new_context(viewport=viewport, service_workers="block", accept_downloads=True)
    ctx.route(re.compile(r"^(?!http://127\.0\.0\.1|ws://127\.0\.0\.1|data:|blob:).*"), lambda r: r.abort())
    if store is not None:
        ctx.add_init_script("(() => { try { if (sessionStorage.getItem('__qa_seed')) return; localStorage.clear(); const s = %s; for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('__qa_seed', '1'); } catch (e) {} })()" % json.dumps(store))
    page = ctx.new_page()
    ev = {"errors": [], "dialogs": [], "downloads": [], "popups": [], "failed": []}
    page.on("pageerror", lambda e: ev["errors"].append("error: " + str(e)[:200]))
    page.on("console", lambda m: ev["errors"].append("consola: " + m.text[:200]) if m.type == "error" and "ERR_FAILED" not in m.text and "net::" not in m.text else None)
    def on_dialog(d):
        ev["dialogs"].append(f"{d.type}: {d.message[:120]}")
        try: d.accept("1" if d.type == "prompt" else None) if d.type == "prompt" else d.accept()
        except Exception: pass
    page.on("dialog", on_dialog)
    page.on("download", lambda d: ev["downloads"].append(d.suggested_filename))
    ctx.on("page", lambda p: (ev["popups"].append(p.url), p.close()) if p != page else None)
    page.on("requestfailed", lambda r: ev["failed"].append(r.url[:120]) if r.url.startswith("http://127.0.0.1") else None)
    return ctx, page, ev


def accept_terms(page):
    try:
        box = page.locator("[data-terms-check]")
        if box.count() and box.first.is_visible():
            box.first.check(timeout=2000); page.locator("[data-notice-close]").first.click(timeout=2000); page.wait_for_timeout(200)
    except Exception:
        pass


def signature(page, controls):
    extra = page.evaluate("() => (document.querySelector('.game-top small, .rio-top small, h1')?.textContent || '').slice(0, 60)")
    key = page.url.split("/")[-1].split("?")[0] + "|" + norm(extra) + "|" + "|".join(sorted(norm(c["type"] + ":" + c["label"]) for c in controls))
    return hashlib.sha1(key.encode()).hexdigest()[:12]


def act(page, c):
    loc = page.locator(f'[data-qa-n="{c["n"]}"]').first
    t = c["type"]
    if t in ("text", "password", "number", "email", "search", "tel", "url", "textarea", "date", "file", "range", "color"):
        return "campo"
    if t == "a" and c["href"] and not c["href"].startswith("#"):
        href = c["href"]
        if re.match(r"^(https?:|mailto:|tel:)", href) and not href.startswith("http://127.0.0.1"):
            return "enlace externo (no se abre)"
        r = page.request.get(page.url.split("#")[0].rsplit("/", 1)[0] + "/" + href.lstrip("./").split("#")[0])
        return f"enlace a archivo: HTTP {r.status}"
    if t == "select":
        n = loc.evaluate("e => { const i = (e.selectedIndex + 1) % e.options.length; if (i === e.selectedIndex) return 0; e.selectedIndex = i; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); return e.options.length; }")
        return "selector cambiado" if n else "selector de una sola opción"
    if c["label"].startswith("Ir al contenido") or c["label"].startswith("Ir al juego"):
        # Enlace de salto: sólo aparece con el teclado. Se prueba enfocándolo y pulsando Intro.
        loc.focus(); page.keyboard.press("Enter"); return "pulsado"
    for attempt in (1, 2):
        try:
            loc.scroll_into_view_if_needed(timeout=1500)
            loc.click(timeout=2000)
            return "pulsado"
        except Exception as e:
            # El juego puede volver a dibujar la pantalla y borrar la marca: se busca de nuevo por su texto.
            again = [x for x in page.evaluate(ENUM) if x["type"] == c["type"] and norm(x["label"]) == norm(c["label"])]
            if attempt == 2 or not again:
                # Un control que se mueve sin parar (las boyas del Río rápido) nunca está «quieto» para
                # la herramienta, aunque una persona sí puede tocarlo: se toca en su centro, como un dedo.
                box = loc.bounding_box() if loc.count() else None
                top = box and page.evaluate("([x, y, n]) => { const el = document.elementFromPoint(x, y), me = document.querySelector(`[data-qa-n='${n}']`); return !!(el && me && (el === me || me.contains(el))); }", [box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, c["n"] if attempt == 1 else again[0]["n"] if again else c["n"]])
                if top:
                    page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2); return "pulsado"
                return "no se pudo pulsar: " + ("otro elemento lo cubre" if box else str(e).splitlines()[0][:110])
            loc = page.locator(f'[data-qa-n="{again[0]["n"]}"]').first


def reach(page, url, path):
    page.goto(url); page.wait_for_timeout(450); accept_terms(page)
    if AULA:
        # Las secciones del aula se completan con datos del servidor: se espera a que la red quede en calma.
        try: page.wait_for_load_state("networkidle", timeout=2500)
        except Exception: pass
        page.wait_for_timeout(200)
    for step in path:
        cs = page.evaluate(ENUM)
        match = [c for c in cs if c["n"] == step["n"] and norm(c["label"]) == norm(step["label"])] or [c for c in cs if norm(c["label"]) == norm(step["label"]) and c["type"] == step["type"]]
        if not match:
            return None
        act(page, match[0]); page.wait_for_timeout(step.get("wait", 500))
    page.wait_for_timeout(150)
    return page.evaluate(ENUM)


def diff(a, b):
    return [k for k in a if a[k] != b[k]]


RESTORE = "(s) => { localStorage.clear(); sessionStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }"


def sweep(browser, name, store, urls, viewport, log):
    """Un contexto por semilla. Antes de cada control se restaura el almacenamiento desde una
    página sin scripts (terminos.html) y se vuelve a cargar la sección: estado limpio sin el
    costo de abrir un navegador nuevo cada vez. Devuelve (estados, terminado)."""
    resume = OUT / f"pendiente-{name}.json"
    if resume.exists():
        saved = json.loads(resume.read_text()); queue = [tuple(x) for x in saved["queue"]]; seen = set(saved["seen"]); states = saved["states"]; partial = saved.get("partial")
    else:
        queue = [(u, []) for u in urls]; seen = set(); states = 0; partial = None
    ctx, page, ev = new_page(browser, None, viewport)
    def fresh(url, path):
        page.goto(APP + "terminos.html"); page.evaluate(RESTORE, store)
        for k in ev: ev[k].clear()
        return reach(page, url, path)
    try:
        while queue and states < MAX_STATES:
            if time.time() - T0 > BUDGET:
                resume.write_text(json.dumps(dict(queue=queue, seen=sorted(seen), states=states, partial=None))); return states, False
            url, path = queue.pop(0)
            start = 0
            if partial and partial["url"] == url and partial["path"] == path:
                start = partial["next"]
            try:
                controls = fresh(url, path)
            except Exception as e:
                log(dict(kind="estado", seed=name, where=url.split("/")[-1], title="", controls=0, errors=["no se pudo abrir: " + str(e).splitlines()[0][:140]])); continue
            if controls is None:
                continue
            sig = signature(page, controls)
            if sig in seen and not start:
                continue
            labels = collections.Counter(norm(c["type"] + ":" + c["label"]) for c in controls)
            if path:
                # Si casi todos los controles son los de la pantalla anterior (se encendió el sonido,
                # se abrió un desplegable), no es una pantalla nueva: no se vuelve a recorrer entera.
                parent = collections.Counter(path[-1].get("labels", []))
                common = sum((labels & parent).values()); total = max(1, sum((labels | parent).values()))
                if common / total >= 0.8:
                    extra = [c for c in controls if (labels - parent)[norm(c["type"] + ":" + c["label"])] > 0]
                    if not extra and not start:
                        continue
                    controls = extra or controls  # sólo lo que apareció
            if not start:
                seen.add(sig); states += 1
            where = url.split("/")[-1] + (" › " + " › ".join(s["label"][:30] for s in path) if path else "")
            title = page.evaluate("() => (document.querySelector('h1')?.textContent || document.title).slice(0, 60)")
            if not start:
                log(dict(kind="estado", seed=name, where=where, title=title, controls=len(controls), errors=list(ev["errors"])))
            partial = None
            all_controls = page.evaluate(ENUM)
            for i, c in enumerate(controls[:MAX_CONTROLS]):
                if i < start:
                    continue
                if time.time() - T0 > BUDGET:
                    resume.write_text(json.dumps(dict(queue=[(url, path)] + queue, seen=sorted(seen), states=states, partial=dict(url=url, path=path, next=i)))); return states, False
                if c["disabled"]:
                    log(dict(kind="control", seed=name, where=where, **c, result="deshabilitado", changed=[], errors=[])); continue
                try:
                    cs = fresh(url, path)
                    # Mismo control aunque cambie su número: el enésimo con el mismo tipo y texto.
                    key = lambda x: (x["type"], norm(x["label"]))
                    occ = [x["n"] for x in all_controls if key(x) == key(c)].index(c["n"])
                    same = [x for x in (cs or []) if key(x) == key(c)]
                    cur = same[occ] if occ < len(same) else None
                    if cur is None:
                        log(dict(kind="control", seed=name, where=where, **c, result="no reproducible (el control cambió al recargar)", changed=[], errors=[])); continue
                    for k in ev: ev[k].clear()
                    before = page.evaluate(SNAP)
                    result = act(page, cur)
                    slow = c["id"] in ("race-ready", "rio-start")
                    page.wait_for_timeout(1400 if slow else 420)
                    try:
                        after = page.evaluate(SNAP)
                    except Exception:
                        page.wait_for_timeout(600); after = page.evaluate(SNAP)
                    changed = diff(before, after)
                    log(dict(kind="control", seed=name, where=where, **c, result=result, changed=changed, errors=list(ev["errors"]), dialogs=list(ev["dialogs"]), downloads=list(ev["downloads"]), popups=list(ev["popups"]), failed=list(ev["failed"])))
                    moved = any(k in changed for k in ("url", "html", "dialogs", "body"))
                    if result == "pulsado" and moved and len(path) < DEPTH and not ev["dialogs"] and after["url"].startswith(APP):
                        queue.append((url, path + [dict(n=c["n"], label=c["label"], type=c["type"], wait=1400 if slow else 420, labels=sorted(labels.elements()))]))
                except Exception as e:
                    log(dict(kind="control", seed=name, where=where, **c, result="excepción del barrido: " + str(e).splitlines()[0][:140], changed=[], errors=list(ev["errors"])))
                    try:
                        ctx.close()
                    except Exception:
                        pass
                    ctx, page, ev = new_page(browser, None, viewport)
    finally:
        try:
            ctx.close()
        except Exception:
            pass
    if resume.exists():
        resume.unlink()
    (OUT / f"hecho-{name}").write_text(str(states))
    return states, True


def play_bases(page):
    cur = "() => { for (const k of Object.keys(localStorage)) { try { const s = JSON.parse(localStorage[k]); if (s && s.current && s.current.questions) return s.current.questions[s.current.index].answer; } catch (e) {} } return null; }"
    page.goto(APP + "index.html#explorar"); page.wait_for_timeout(600); accept_terms(page)
    page.locator('[data-trail="bases"]').first.click(); page.wait_for_timeout(600)
    for k in range(8):
        page.wait_for_selector(".answer", timeout=5000); page.wait_for_timeout(200)
        if k == 2:
            wrong = page.locator(".answer:not([disabled])").first; wrong.click(); page.wait_for_timeout(400)
        page.locator(f'.answer[data-answer="{page.evaluate(cur)}"]').click(); page.wait_for_timeout(800)
    page.wait_for_timeout(900)


def main():
    f = open(OUT / f"barrido-{TAG}.jsonl", "a")
    def log(rec):
        f.write(json.dumps(rec, ensure_ascii=False) + "\n"); f.flush()
    phone, desk = dict(width=360, height=740), dict(width=1280, height=720)
    only = os.environ.get("QA_SEEDS", "").split(",") if os.environ.get("QA_SEEDS") else None
    cache = OUT / "semillas.json"; stores = json.loads(cache.read_text()) if cache.exists() else {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        if "nuevo" not in stores:
            # Perfil nuevo (lo que ve quien abre el juego por primera vez) y perfil con una partida terminada.
            ctx, page, _ = new_page(b, None, phone); page.goto(APP + "index.html#explorar"); page.wait_for_timeout(800); accept_terms(page); stores["nuevo"] = page.evaluate(STORE); ctx.close()
            ctx, page, _ = new_page(b, stores["nuevo"], phone); play_bases(page); stores["con-partida"] = page.evaluate(STORE); ctx.close()
        if AULA and "docente-con-grupo" not in stores:
            # Docente con grupo en el aula local, y estudiante que entró por el enlace y jugó una partida.
            ctx, page, _ = new_page(b, None, desk); page.goto(APP + "index.html#aula"); page.wait_for_timeout(800); accept_terms(page)
            page.wait_for_selector("#group-create", timeout=15000)
            page.fill("#group-create [name=name]", "Barrido C27"); page.fill("#group-create [name=students]", "Ana\nBeto\nCarla\nDavid")
            page.click("#group-create details.aula-server summary"); page.fill("#group-create [name=endpoint]", AULA); page.click("#group-create button.primary")
            page.wait_for_selector("#group-copy", timeout=20000); link = page.get_attribute("#group-copy", "data-link"); stores["docente-con-grupo"] = page.evaluate(STORE); ctx.close()
            ctx, page, _ = new_page(b, None, phone); page.goto(link); page.wait_for_timeout(800); accept_terms(page)
            page.wait_for_selector("text=¿Cuál es tu número de lista?", timeout=20000); page.click(".who-name:has-text('1') >> nth=0"); page.click("#who-yes"); page.wait_for_url(re.compile(r"#explorar$"), timeout=20000)
            play_bases(page); page.wait_for_timeout(1500); stores["estudiante-en-grupo"] = page.evaluate(STORE); ctx.close()
        cache.write_text(json.dumps(stores))
        route = lambda rs: [APP + "index.html" + r for r in rs]
        seeds = [("nuevo", route(ROUTES) + [APP + x for x in PAGES], phone),
                 ("con-partida", route(("#logro", "#progreso", "#explorar")), phone),
                 ("escritorio", route(("#explorar", "#progreso", "#docentes", "#rapido")), desk),
                 ("docente-con-grupo", route(("#aula", "#docentes", "#explorar", "#progreso")), desk),
                 ("estudiante-en-grupo", route(("#explorar", "#progreso", "#aula", "#grupo")), phone)]
        for name, urls, vp in seeds:
            if (only and name not in only) or (name != "escritorio" and name not in stores) or (OUT / f"hecho-{name}").exists():
                continue
            store = stores["con-partida"] if name == "escritorio" else stores[name]
            n, done = sweep(b, name, store, urls, vp, log)
            print(name, n, "estados", "terminado" if done else "continúa en la siguiente llamada", round(time.time() - T0), "s", flush=True)
            if not done:
                break
        b.close()
    f.close()


if __name__ == "__main__":
    main()
