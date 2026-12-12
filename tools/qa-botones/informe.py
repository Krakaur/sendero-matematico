"""Resume los resultados del barrido de controles. Uso: python3 tools/qa-botones/informe.py CARPETA [CARPETA…]"""
import json, sys, collections
import glob
rows = [json.loads(l) for d in sys.argv[1:] for f in sorted(glob.glob(d + "/barrido*.jsonl")) for l in open(f)]
st = [r for r in rows if r["kind"] == "estado"]; cs = [r for r in rows if r["kind"] == "control"]
QUIET = {"focus", "scroll"}
def klass(r):
    res = r["result"]
    if r.get("errors"): return "ERROR"
    if res.startswith("excepción"): return "EXCEPCION"
    if res.startswith("no se pudo"): return "NO-PULSABLE"
    if res.startswith("no reproducible"): return "NO-REPRODUCIBLE"
    if res in ("deshabilitado", "campo") or res.startswith("enlace externo") or res.startswith("selector de una"): return "omitido"
    if res.startswith("enlace a archivo"): return "ok" if "HTTP 200" in res else "ENLACE-ROTO"
    effect = [k for k in r["changed"] if k not in QUIET] or r.get("dialogs") or r.get("downloads") or r.get("popups")
    if effect: return "ok"
    if r.get("submit") and r.get("invalidForm"): return "formulario-pide-datos"
    return "SIN-EFECTO"
count = collections.Counter(klass(r) for r in cs)
print(len(st), "estados;", len(cs), "controles;", dict(count))
print("semillas:", collections.Counter(s["seed"] for s in st))
for s in st:
    if s["errors"]: print("ESTADO CON ERROR", s["where"], s["errors"][:2])
for k in ("ERROR", "EXCEPCION", "ENLACE-ROTO", "NO-REPRODUCIBLE", "NO-PULSABLE", "SIN-EFECTO"):
    seen = collections.Counter((r["seed"], r["where"][:58], r["type"], r["label"][:44], (r["errors"] or [r["result"]])[0][:110] if k in ("ERROR", "EXCEPCION", "ENLACE-ROTO") else ",".join(r["changed"])) for r in cs if klass(r) == k)
    if seen: print(f"\n== {k} ({sum(seen.values())}) ==")
    for key, n in sorted(seen.items()): print("  ", *key, f"×{n}" if n > 1 else "")
