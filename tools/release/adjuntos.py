"""Genera los adjuntos de una publicación formal: declaración de IA y bitácora de autoría en PDF.

Uso: python3 tools/release/adjuntos.py <versión> <carpeta de salida>
Ver docs/PROTOCOLO-DE-PUBLICACION.md. No publica nada: sólo escribe los PDF.
"""
import sys, datetime
from pathlib import Path
import markdown
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
CSS = "body{font:11pt/1.45 Georgia,serif;color:#111;margin:0}h1{font-size:18pt;margin:0 0 8pt}h2{font-size:13.5pt;margin:16pt 0 4pt}h3{font-size:11.5pt;margin:12pt 0 3pt}p,li{margin:0 0 5pt}code{font-size:9.5pt}table{border-collapse:collapse}td,th{border:1px solid #888;padding:3pt 5pt;font-size:9.5pt}.pie{margin-top:18pt;border-top:1px solid #888;padding-top:5pt;font-size:8.5pt;color:#333}"


def pdf(page, source, title, version, out):
    body = markdown.markdown((ROOT / source).read_text(encoding="utf-8"), extensions=["tables"])
    foot = f"Sendero Matemático · versión {version} · generado el {datetime.date.today().isoformat()} a partir de {source} del repositorio."
    page.set_content(f"<!doctype html><html lang='es'><meta charset='utf-8'><title>{title}</title><style>{CSS}</style><body>{body}<p class='pie'>{foot}</p></body></html>")
    page.pdf(path=str(out), format="Letter", margin=dict(top="18mm", bottom="18mm", left="20mm", right="20mm"), print_background=True)


def main():
    version, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(); page = b.new_page()
        pdf(page, "docs/DECLARACION-IA.md", "Declaración sobre el uso de IA", version, out / f"DECLARACION-IA-{version}.pdf")
        pdf(page, "docs/BITACORA-AUTORIA.md", "Bitácora de autoría", version, out / f"BITACORA-AUTORIA-{version}.pdf")
        b.close()
    for f in sorted(out.glob(f"*-{version}.pdf")):
        print(f.name, f.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
