"""Banco de pruebas C21: cada juego bajo motores, vistas y condiciones distintas.

Uso: python3 harness.py <salida> <lista de casos JSON>  (casos generados por plan.py)
Cada caso = {game, engine, profile, cond}. Registra detectores y una tira de capturas.
"""
import json, os, random, re, sys, time, traceback
from playwright.sync_api import sync_playwright

BASE = os.environ.get("QA_BASE", "http://127.0.0.1:8768/")
# C24: QA_TRAIL fija el camino aritmético (p. ej. division) en copa, calma, rápido y juntos.
TRAIL = os.environ.get("QA_TRAIL")
PROFILES = {
    "win": dict(viewport=dict(width=1280, height=690)),
    "win125": dict(viewport=dict(width=1093, height=584)),
    "phone": dict(viewport=dict(width=360, height=740), is_mobile=True, has_touch=True, device_scale_factor=2),
    "phone-small": dict(viewport=dict(width=320, height=568), is_mobile=True, has_touch=True, device_scale_factor=2),
    "land": dict(viewport=dict(width=640, height=360), is_mobile=True, has_touch=True, device_scale_factor=2),
}
SAMPLER = r"""
(()=>{if(window.__qa)return;window.__qa={errors:[],samples:[],shifts:0,frames:[],log:[]};
addEventListener('error',e=>__qa.errors.push('error: '+(e.message||e.target?.src||e.type)));
addEventListener('unhandledrejection',e=>__qa.errors.push('rejection: '+String(e.reason&&e.reason.message||e.reason)));
const ce=console.error;console.error=(...a)=>{__qa.errors.push('console: '+a.map(String).join(' ').slice(0,300));ce.apply(console,a)};
try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__qa.shifts+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}
let last=performance.now();const tick=t=>{__qa.frames.push(Math.round(t-last));last=t;if(__qa.frames.length>3000)__qa.frames.shift();requestAnimationFrame(tick)};requestAnimationFrame(tick);
setInterval(()=>{const out=[];for(const el of document.querySelectorAll('[data-racer],[data-boat],[data-room-racer]')){const r=el.getBoundingClientRect();if(!r.width)continue;const cs=getComputedStyle(el);
 const key=(el.dataset.racer!==undefined?'r':el.dataset.boat!==undefined?'b':'m')+(el.dataset.racer??el.dataset.boat??el.dataset.roomRacer);
 out.push([key,Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),cs.visibility!=='hidden'&&+cs.opacity>0.05&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?1:0,el.dataset.edge||''])}
 __qa.samples.push([Math.round(performance.now()),location.hash,document.hidden?1:0,out]);if(__qa.samples.length>4000)__qa.samples.shift()},100);
})();
"""
QUOTA = r"""
(()=>{const real=Storage.prototype.setItem;let armed=false;window.__armQuota=()=>armed=true;
Storage.prototype.setItem=function(k,v){if(armed&&String(v).length>200){const e=new DOMException('QuotaExceededError','QuotaExceededError');throw e;}return real.call(this,k,v)};})();
"""
CHECK = r"""
(sel)=>{const vis=el=>{const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
const req=[...document.querySelectorAll(sel)].filter(vis);
const res={required:req.length,offscreen:[],intercepted:[],small:[],overflowX:document.documentElement.scrollWidth>innerWidth+1,
 scrollH:document.documentElement.scrollHeight,innerH:innerHeight,scrollY:Math.round(scrollY)};
for(const el of req){const r=el.getBoundingClientRect();const lab=(el.textContent||el.getAttribute('aria-label')||el.id||el.className).trim().slice(0,24);
 if(r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1)res.offscreen.push([lab,Math.round(r.top),Math.round(r.bottom)]);
 else if(!el.disabled){let cov=0,by='';for(const fx of [.2,.5,.8])for(const fy of [.2,.5,.8]){const t=document.elementFromPoint(r.left+r.width*fx,r.top+r.height*fy);if(t&&t!==el&&!el.contains(t)){cov++;by=(t.className||t.tagName).toString().slice(0,40)}}
  if(cov>=3)res.intercepted.push([lab,cov+'/9',by])}
 if(r.bottom+scrollY>innerHeight+1)res.belowFold=(res.belowFold||0)+1;
 if(!el.disabled&&Math.min(r.width,r.height)<40)res.small.push([lab,Math.round(r.width),Math.round(r.height)])}
res.stageH=Math.round(document.querySelector('.race-stage,.rio-stage')?.getBoundingClientRect().height||0);
const main=document.querySelector('main')||document.body;res.words=(main.innerText||'').split(/\s+/).filter(Boolean).length;
const clip=[...main.querySelectorAll('button,h1,h2,h3,p,span,strong,label')].filter(el=>vis(el)&&el.getBoundingClientRect().width>2&&getComputedStyle(el).position!=='absolute'||el.closest('.rio-plate')).filter(el=>vis(el)&&el.getBoundingClientRect().width>2&&el.children.length===0&&el.scrollWidth>el.clientWidth+2&&['hidden','clip'].includes(getComputedStyle(el).overflowX)).map(el=>el.textContent.trim().slice(0,30));
res.clipped=clip.slice(0,8);return res}
"""
ANSWER_SEL = "[data-answer],[data-room-answer],.rio-buoy"
EQ = re.compile(r"^\s*(\d+)\s*([+\-−×x÷])\s*(\d+)\s*(=\s*\??)?\s*$")


def solve(a, op, b):
    a, b = int(a), int(b)
    return {"+": a + b, "-": a - b, "−": a - b, "×": a * b, "x": a * b, "÷": a // b if b else None}[op]


def arith_step(page, wrong=False):
    """Lee la operación visible, como un niño, y toca la respuesta (o una errónea)."""
    groups = page.evaluate(r"""(sel)=>{const out=[];
     const eqs=[...document.querySelectorAll('h1,h2,h3,p,div,span,strong')].filter(e=>e.children.length<=3&&/^\s*\d+\s*[+\-−×x÷]\s*\d+\s*(=\s*\??)?\s*$/.test(e.innerText||'')&&e.getBoundingClientRect().width>0);
     for(const eq of eqs){let box=eq.parentElement;while(box&&!box.querySelector(sel))box=box.parentElement;if(!box)continue;
      const btns=[...box.querySelectorAll(sel)].filter(b=>!b.disabled&&b.getBoundingClientRect().width>0);
      if(btns.length)out.push({eq:eq.innerText.trim(),opts:btns.map(b=>b.innerText.trim())})}
     const seen=new Set();return out.filter(g=>{const k=g.eq+'|'+g.opts.join(',');if(seen.has(k))return false;seen.add(k);return true})}""", ANSWER_SEL)
    clicked = 0
    if not groups:
        w = page.evaluate(r"""()=>{const i=document.querySelector('.question-card input:not([disabled])');if(!i)return null;const e=[...document.querySelectorAll('.question-card .equation,.question-card h1')].map(x=>x.innerText.trim())[0]||'';return e}""")
        if w is not None:
            m = EQ.match(w.replace('= ?','=?').replace('\n',' '))
            if m:
                val = solve(m.group(1), m.group(2), m.group(3)) + (7 if wrong else 0)
                page.locator('.question-card input:not([disabled])').first.fill(str(val))
                page.locator('.question-card input:not([disabled])').first.press('Enter')
                return {"written": val}
    for g in groups[:4]:
        m = EQ.match(g["eq"].replace("= ?", "=?").replace("\n", " "))
        if not m:
            continue
        val = solve(m.group(1), m.group(2), m.group(3))
        opts = g["opts"]
        target = str(val)
        if wrong:
            others = [o for o in opts if o != target]
            if others:
                target = others[0]
        pt = page.evaluate(r"""([sel,target])=>{const b=[...document.querySelectorAll(sel)].find(b=>!b.disabled&&b.innerText.trim()===target&&b.getBoundingClientRect().width>0);
          if(!b)return null;b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}""", [ANSWER_SEL, target])
        if pt:
            if page.context.__dict__.get('_touch'):
                page.touchscreen.tap(pt[0], pt[1])
            else:
                page.mouse.click(pt[0], pt[1])
            clicked += 1
    return {"clicked": clicked, "groups": len(groups)}


SKIP = re.compile(r"Pausar|Salir|Volver|Elegir otro|Cambiar|Exportar|Guardar informe|Descargar|Terminar este|Liberar|Copiar|Crear sala|Entrar en la sala|Reconectar|✕|Borrar|Eliminar", re.I)


def monkey_step(page, rnd, scope="main"):
    """Toca un control visible al azar (exploración), como un niño curioso."""
    cands = page.evaluate(r"""(scope)=>{const root=document.querySelector(scope)||document.body;
     return [...root.querySelectorAll('button,input,select,[role=button],textarea')].map((el,i)=>{const r=el.getBoundingClientRect();return {i,tag:el.tagName,type:el.type||'',text:(el.innerText||el.value||el.getAttribute('aria-label')||'').trim().slice(0,40),ok:!el.disabled&&r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden',primary:el.classList.contains('primary')}}).filter(c=>c.ok)}""", scope)
    cands = [c for c in cands if not SKIP.search(c["text"])]
    if not cands:
        return {"none": True}
    prim = [c for c in cands if c["primary"]]
    c = rnd.choice(prim) if prim and rnd.random() < 0.45 else rnd.choice(cands)
    el = page.locator(f"{scope} button, {scope} input, {scope} select, {scope} [role=button], {scope} textarea").nth(c["i"])
    try:
        if c["tag"] == "INPUT" and c["type"] in ("number", "text", "tel", ""):
            el.fill(str(rnd.randint(0, 12)), timeout=2000)
            el.press("Enter", timeout=2000)
        elif c["tag"] == "SELECT":
            opts = el.locator("option").count()
            el.select_option(index=rnd.randrange(max(1, opts)), timeout=2000)
        elif c["tag"] == "TEXTAREA":
            el.fill("porque sí", timeout=2000)
        else:
            el.click(timeout=2500)
        return {"did": c["text"] or c["tag"]}
    except Exception as e:
        return {"fail": (c["text"] or c["tag"]) + " · " + str(e).split("\n")[0][:120]}


def dismiss_notice(page):
    # C25: una persona adulta marca la casilla y acepta (antes: «Entendido, continuar»).
    try:
        box = page.locator("[data-terms-check]")
        if box.count() and box.first.is_visible():
            box.first.check(timeout=2000)
            page.locator("[data-notice-close]").first.click(timeout=2000)
            return
    except Exception:
        pass
    for t in ("Entendido, continuar",):
        loc = page.get_by_text(t, exact=False)
        if loc.count():
            try:
                loc.first.click(timeout=2000)
            except Exception:
                pass


class Run:
    def __init__(self, page, out, name):
        self.page, self.out, self.name, self.n = page, out, name, 0
        self.checks, self.events = [], []

    def shot(self, tag):
        self.n += 1
        p = f"{self.out}/{self.name}-{self.n:02d}-{tag}.png"
        try:
            self.page.screenshot(path=p, timeout=8000)
        except Exception as e:
            self.events.append("shot-fail " + str(e)[:80])

    def check(self, tag, sel=ANSWER_SEL + ",button.primary,#race-ready,#rio-start,.rio-go"):
        try:
            c = self.page.evaluate(CHECK, sel)
            c["tag"] = tag
            self.checks.append(c)
        except Exception as e:
            self.events.append("check-fail " + str(e)[:100])


def play(game, page, run, rnd, cond, ctx):
    pg = page
    wait = pg.wait_for_timeout
    if game in ("copa", "calma"):
        pg.goto(BASE + "index.html#explorar"); wait(900); dismiss_notice(pg); wait(300)
        mode = "race" if game == "copa" else "calm"
        pg.locator(f'[data-mode="{mode}"]').first.click(); wait(200)
        trail = TRAIL or rnd.choice(["suma", "resta", "multi", "tablas20"])
        run.events.append("trail " + trail)
        pg.locator(f'[data-trail="{trail}"]').first.click(); wait(800)
        run.shot("preparacion"); run.check("preparacion")
        if pg.locator("#race-ready").count():
            pg.locator("#race-ready").click(); wait(3200)
        for k in range(8):
            if cond == "quota" and k == 2:
                pg.evaluate("window.__armQuota&&__armQuota()")
            if cond == "offline" and k == 3:
                ctx.set_offline(True); run.events.append("offline")
            if cond == "hidden" and k == 4:
                hide_and_resume(pg, run)
            if cond == "rotate" and k == 3:
                v = pg.viewport_size; pg.set_viewport_size(dict(width=v["height"], height=v["width"])); wait(700); run.shot("girado"); run.check("girado")
            wait(1800 if k < 2 else 900)
            run.check(f"reto{k+1}")
            if k in (0, 2, 5):
                run.shot(f"reto{k+1}")
            r = arith_step(pg, wrong=(k == 1))
            if k == 1:
                wait(900); run.shot("error"); run.check("error")
                r2 = arith_step(pg)
                run.events.append(f"corrige {r2}")
            if cond == "rapid" and k == 2:
                for _ in range(3):
                    arith_step(pg)
            run.events.append(f"r{k+1} {r}")
            if pg.locator("#finish-title, .race-award, .finish").count():
                break
        wait(2500); run.shot("final"); run.check("final")
    elif game == "rapido":
        pg.goto(BASE + "index.html#rapido"); wait(1000); dismiss_notice(pg); wait(300)
        tr = TRAIL or rnd.choice(["suma", "resta", "multi"])
        if pg.locator(f'[data-rio-trail="{tr}"]').count():
            pg.locator(f'[data-rio-trail="{tr}"]').first.click()
        run.shot("preparacion"); run.check("preparacion")
        pg.locator("#rio-start").click(); wait(3800); run.shot("salida")
        t0 = time.time(); k = 0
        while time.time() - t0 < 40 and not pg.locator(".rio-results").count():
            if cond == "offline" and k == 3:
                ctx.set_offline(True)
            if cond == "hidden" and k == 5:
                hide_and_resume(pg, run)
            if cond == "rotate" and k == 4:
                v = pg.viewport_size; pg.set_viewport_size(dict(width=v["height"], height=v["width"])); wait(700); run.shot("girado")
            if k in (1, 6):
                run.check(f"reto{k}"); run.shot(f"reto{k}")
            wait(rnd.choice([400, 1500, 3000]))
            r = arith_step(pg, wrong=(k == 2))
            if cond == "rapid" and k == 4:
                for _ in range(4):
                    arith_step(pg)
            run.events.append(f"r{k} {r}"); k += 1
        wait(1500); run.shot("final"); run.check("final", ".rio-results button,.rio-go")
    elif game == "razonar":
        pg.goto(BASE + "index.html#explorar"); wait(900); dismiss_notice(pg); wait(300)
        pg.locator('[data-trail="razonar"]').first.click(); wait(1200)
        run.shot("inicio"); run.check("inicio")
        monkey(pg, run, rnd, 40, "razonar")
    elif game == "taller":
        pg.goto(BASE + "index.html#taller"); wait(1000); dismiss_notice(pg); wait(300)
        run.shot("hub"); run.check("hub", "button.primary,[data-project-new]")
        b = pg.locator("[data-project-new]")
        if b.count():
            b.nth(rnd.randrange(b.count())).click(); wait(1000)
        run.shot("inicio"); run.check("inicio", "main button")
        monkey(pg, run, rnd, 45, "taller")
    elif game == "mision":
        pg.goto(BASE + "index.html#mision"); wait(1000); dismiss_notice(pg); wait(300)
        run.shot("hub")
        if pg.locator('[data-packets="start"]').count():
            pg.locator('[data-packets="start"]').click(); wait(900)
        run.shot("inicio"); run.check("inicio", "main button,main input")
        monkey(pg, run, rnd, 45, "mision")
    elif game == "juntos":
        pg.goto(BASE + "juntos.html"); wait(1200); dismiss_notice(pg); wait(300)
        run.shot("intro"); run.check("intro", "main button")
        if TRAIL and pg.locator("#room-trail").count():
            pg.locator("#room-trail").select_option(TRAIL)
        if pg.locator("#local-create").count():
            pg.locator("#local-create").click(); wait(900)
        run.shot("prep"); run.check("prep", "main button")
        for _ in range(6):
            for b in pg.locator('[data-ready]').all():
                if 'Estoy listo' in (b.inner_text() or ''):
                    try: b.click(timeout=1500)
                    except Exception: pass
            if pg.locator("#room-start:not([disabled])").count():
                pg.locator("#room-start").click(); wait(3500); break
            wait(400)
        for k in range(10):
            run.check(f"ronda{k}", "[data-room-answer]")
            if k in (0, 4):
                run.shot(f"ronda{k}")
            r = arith_step(pg, wrong=(k == 1)); run.events.append(f"r{k} {r}"); wait(900)
            if pg.locator("#room-rematch").count():
                break
        run.shot("final")


def monkey(pg, run, rnd, steps, tag):
    for k in range(steps):
        r = monkey_step(pg, rnd)
        run.events.append(f"m{k} {r}")
        pg.wait_for_timeout(450)
        if k % 6 == 5:
            run.check(f"{tag}{k}", "main button,main input,main select")
        if k % 9 == 8:
            run.shot(f"{tag}{k}")
        if r.get("none"):
            break


def hide_and_resume(pg, run):
    pg.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'))}""")
    pg.wait_for_timeout(4000)
    pg.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});document.dispatchEvent(new Event('visibilitychange'))}""")
    pg.wait_for_timeout(900)
    run.shot("tras-pausa"); run.check("tras-pausa")
    run.events.append("hidden 4s and resumed")


def analyse(samples, w, h):
    """Saltos (teletransportes), apariciones súbitas y rivales quietos."""
    tracks = {}
    for t, hsh, hidden, out in samples:
        for key, x, y, vis, edge in out:
            tracks.setdefault(key, []).append((t, x, y, vis, hsh, hidden, edge))
    jumps, pops, still = [], [], []
    lim = max(70, 0.12 * w)
    for key, tr in tracks.items():
        run_start = None
        for a, b in zip(tr, tr[1:]):
            if b[4] != a[4] or b[0] - a[0] > 250 or a[5] or b[5]:
                run_start = None
                continue
            d = ((b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2) ** 0.5
            if a[3] and b[3] and d > lim:
                jumps.append((key, a[0], round(d), (a[1], a[2]), (b[1], b[2]), a[6] + "→" + b[6]))
            if not a[3] and b[3] and 0.15 * w < b[1] < 0.85 * w and 0.15 * h < b[2] < 0.85 * h:
                pops.append((key, b[0], (b[1], b[2])))
            if key[1:] not in ("0",) and b[3]:
                if d < 0.2:
                    run_start = run_start or a[0]
                    if b[0] - run_start > 5000:
                        still.append((key, run_start, b[0]))
                        run_start = b[0]
                else:
                    run_start = None
    return dict(jumps=jumps[:20], jumpCount=len(jumps), pops=pops[:10], still=still[:10], tracks=sorted(tracks))


def run_case(p, case, out):
    game, engine, prof, cond = case["game"], case["engine"], case["profile"], case["cond"]
    name = f"{game}-{engine}-{prof}-{cond}"
    rnd = random.Random(hash(name) & 0xFFFF)
    largs = ["--js-flags=--max-old-space-size=40", "--renderer-process-limit=1", "--disable-gpu", "--memory-pressure-off"] if cond == "lowmem" and engine == "chromium" else []
    b = getattr(p, engine).launch(args=largs)
    opts = dict(PROFILES[prof])
    if engine == "firefox":
        opts.pop("is_mobile", None)
    if cond == "reduced":
        opts["reduced_motion"] = "reduce"
    ctx = b.new_context(**opts)
    ctx.add_init_script(SAMPLER)
    external = []
    def guard(route):
        u = route.request.url
        if u.startswith(BASE) or u.startswith('data:') or u.startswith('blob:'):
            return route.continue_()
        external.append(u[:120]); return route.abort()
    ctx.route('**/*', guard)
    if cond == "quota":
        ctx.add_init_script(QUOTA)
    page = ctx.new_page()
    ctx.__dict__['_touch'] = bool(opts.get('has_touch'))
    perrs = []
    page.on("pageerror", lambda e: perrs.append(str(e)[:300]))
    if cond == "cpu6" and engine == "chromium":
        cdp = ctx.new_cdp_session(page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 6})
    run = Run(page, out, name)
    t0 = time.time(); fatal = None
    try:
        play(game, page, run, rnd, cond, ctx)
    except Exception as e:
        fatal = traceback.format_exc().splitlines()[-1][:300]
        run.shot("fatal")
    qa = {}
    try:
        qa = page.evaluate("()=>({errors:__qa.errors,samples:__qa.samples,shifts:__qa.shifts,frames:__qa.frames})")
    except Exception as e:
        qa = {"errors": ["no-eval " + str(e)[:100]], "samples": [], "frames": [], "shifts": None}
    v = page.viewport_size
    fr = sorted(qa.get("frames") or [0])
    res = dict(case=case, name=name, seconds=round(time.time() - t0, 1), fatal=fatal, pageErrors=perrs, appErrors=qa.get("errors"),
               cls=qa.get("shifts"), frameP50=fr[len(fr) // 2], frameP95=fr[int(len(fr) * .95)], longFrames=sum(1 for f in fr if f > 100),
               external=external[:10],motion=analyse(qa.get("samples") or [], v["width"], v["height"]), checks=run.checks, events=run.events[-60:])
    ctx.close(); b.close()
    return res


if __name__ == "__main__":
    out = sys.argv[1]; cases = json.loads(open(sys.argv[2]).read())
    os.makedirs(out, exist_ok=True)
    with sync_playwright() as p:
        for case in cases:
            r = run_case(p, case, out)
            with open(f"{out}/results.jsonl", "a") as f:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
            print(r["name"], r["seconds"], "fatal" if r["fatal"] else "", flush=True)
