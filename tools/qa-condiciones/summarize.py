import json, sys, collections
rows = [json.loads(l) for l in open(sys.argv[1])]
print(len(rows), "corridas")
agg = collections.defaultdict(list)
for r in rows:
    c = r["case"]; key = f'{c["game"]:7s} {c["engine"]:8s} {c["profile"]:11s} {c["cond"]:8s}'
    flags = []
    if r["fatal"]: flags.append("FATAL " + r["fatal"][:90])
    errs = sorted(set((r["pageErrors"] or []) + (r["appErrors"] or [])))
    if errs: flags.append("ERR " + " | ".join(e[:90] for e in errs[:3]))
    if r.get("external"): flags.append("EXT " + ",".join(r["external"][:2]))
    m = r["motion"]
    if m["jumpCount"]: flags.append(f'SALTOS {m["jumpCount"]} {m["jumps"][:2]}')
    if m["pops"]: flags.append(f'APARICIONES {len(m["pops"])} {m["pops"][:2]}')
    if m["still"]: flags.append(f'QUIETOS {len(m["still"])} {[s[0] for s in m["still"]][:4]}')
    play = [k for k in r["checks"] if k["tag"].startswith(("reto", "ronda", "error", "girado", "tras"))]
    off = [(k["tag"], k["offscreen"][:2]) for k in play if k["offscreen"]]
    if off: flags.append(f"FUERA {off[:2]}")
    inter = [(k["tag"], k["intercepted"][:2]) for k in r["checks"] if k["intercepted"]]
    if inter: flags.append(f"TAPADOS {inter[:2]}")
    fold = [k["tag"] for k in play if k.get("belowFold")]
    if fold: flags.append(f"BAJO-PLIEGUE {fold[:3]}")
    if any(k["overflowX"] for k in r["checks"]): flags.append("DESBORDE-X")
    clip = sorted({x for k in r["checks"] for x in k["clipped"]})
    if clip: flags.append(f"RECORTADO {clip[:3]}")
    small = sorted({tuple(x) for k in r["checks"] for x in k["small"]})
    if small: flags.append(f"PEQUEÑOS {len(small)} {list(small)[:2]}")
    if r["cls"] and r["cls"] > 0.25: flags.append(f'CLS {r["cls"]:.2f}')
    if r["longFrames"] > 20: flags.append(f'CUADROS-LARGOS {r["longFrames"]} p95={r["frameP95"]}')
    words = [k["words"] for k in play]
    if words and max(words) > 120: flags.append(f"PALABRAS {max(words)}")
    agg[c["game"]].append((key, flags, r["seconds"]))
for g, lst in agg.items():
    print("\n######", g)
    for key, flags, sec in lst:
        print(key, f"{sec:5.1f}s", "OK" if not flags else "")
        for f in flags: print("      -", f)
