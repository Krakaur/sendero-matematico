"""Registro local del recorrido C28/C29. Sólo usa la biblioteca estándar."""
import argparse
import csv
import hashlib
import json
import os
import re
import tempfile
from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal, ROUND_FLOOR, ROUND_HALF_UP
from pathlib import Path


# Nombre, dependencias, pruebas documentales requeridas.
ETAPAS = {
    "preparacion": ([], "apk dispositivo protocolo cuotas_antes presupuesto cegamiento"),
    "dos_alumnos": (["preparacion"], "dictamen_alumno capturas cambio_equipo sin_red reenvio acuses fuente"),
    "dos_destinos": (["dos_alumnos"], "dictamen_docente dictamen_investigador detalle_visible descarga servidor cotejo cuotas_despues"),
    "rio": (["dos_destinos"], "traza reloj video dictamen"),
    "percepcion": (["dos_destinos"], "clave_sellada respuestas_ciegas contraste movimiento audio limitaciones"),
    "primero": (["dos_destinos"], "inventario objetivos prototipos prueba_dispositivo decision"),
    "c28": (["dos_destinos"], "contrato datos_conocidos csv grafica nido guion linea_base regresiones revisiones"),
    "c29_producto": (["c28"], "cuatro_vistas textos interfaz_adaptable apk_firmada huella revisiones"),
    "seis_alumnos": (["c29_producto"], "protocolo seis_trayectorias cambio_equipo dictamen_alumno dictamen_docente dictamen_investigador servidor cotejo revocacion cuotas"),
    "expediente": (["seis_alumnos","rio","percepcion","primero"], "bitacora cronologia incidencias evidencia_trl handoff declaracion_pdf bitacora_pdf"),
    "doi": (["expediente"], "permiso_del_autor release adjuntos_publicos doi_verificado"),
}
MAX_EVIDENCIA = 64 * 1024 * 1024
MAX_CSV = 4 * 1024 * 1024
APK_BASE = "298fbad94503cc0c078129a58956b731ce176c7b403e875daf93cd8bec8bc685"


class Desacuerdo(ValueError):
    """Comparación realizada con fuentes presentes y resultado discordante."""


def coinciden(condicion, mensaje):
    if not condicion:
        raise Desacuerdo(mensaje)


def exigir(condicion, mensaje):
    if not condicion:
        raise ValueError(mensaje)


def leer_json(path):
    exigir(path.stat().st_size <= MAX_CSV, f"JSON excesivo: {path.name}")
    return json.loads(path.read_text(encoding="utf-8-sig"))


def fijar(path, data):
    """Publica un archivo completo una sola vez, incluso con dos coordinadores."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write((json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode())
        temp = Path(tmp.name)
    try:
        os.link(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def huella(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def leer_csv(path, columnas):
    exigir(0 < path.stat().st_size <= MAX_CSV, f"CSV fuera de presupuesto: {path.name}")
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        exigir(columnas.issubset(reader.fieldnames or []), f"Faltan columnas en {path.name}: {sorted(columnas)}")
        return list(reader)


def entero(texto):
    exigir(isinstance(texto, str) and texto.isascii() and texto.isdigit(), f"Entero no válido: {texto!r}")
    return int(texto)


def eventos(path):
    datos = {}
    for r in leer_csv(path, {"id","persona","juego","nivel","ms"}):
        clave = r["id"].strip()
        dims = tuple(r[k].strip() for k in ("persona","juego","nivel"))
        exigir(clave and all(dims), f"Identidad incompleta en {path.name}")
        coinciden(clave not in datos, f"ID duplicado en {path.name}: {clave}")
        datos[clave] = (*dims, None if r["ms"]=="" else entero(r["ms"]))
    exigir(datos, f"Sin registros en {path.name}")
    return datos


def comparar(carpeta, personas):
    rutas = {k: carpeta/(k+".csv") for k in ("origen","servidor","investigacion","docente")}
    for path in rutas.values():
        exigir(path.is_file() and 0<path.stat().st_size<=MAX_CSV, f"Falta una fuente válida: {path.name}")
    base = eventos(rutas["origen"])
    for canal in ("servidor","investigacion"):
        otro = eventos(rutas[canal])
        faltan = sorted(base.keys()-otro.keys())
        sobran = sorted(otro.keys()-base.keys())
        distintos = sorted(k for k in base.keys() & otro.keys() if base[k]!=otro[k])
        coinciden(not (faltan or sobran or distintos),
               f"{canal}: faltan {faltan[:8]}, sobran {sobran[:8]}, cambian {distintos[:8]}")
    totales = defaultdict(lambda: [0,0,0])
    for alumno,juego,nivel,ms in base.values():
        grupo = totales[alumno,juego]
        grupo[0] += 1
        if ms is not None:
            grupo[1] += ms
            grupo[2] += 1
    exigir(len({p for p,j in totales}) == personas, "El número de personas no coincide con el protocolo")
    vistos = set()
    resumen = []
    for r in leer_csv(rutas["docente"], {"persona","juego","cantidad","valor","unidad_ms","regla","texto_visible"}):
        key = (r["persona"].strip(), r["juego"].strip())
        coinciden(key in totales and key not in vistos, f"Fila docente inesperada o duplicada: {key}")
        literal = r["texto_visible"].strip().lower()
        vistos.add(key)
        n, ms, medidos = totales[key]
        if r["cantidad"].strip():
            coinciden(entero(r["cantidad"])==n, f"Partidas distintas en la vista docente: {key}")
        if medidos==0:
            coinciden(literal=="sin dato" and not r["valor"].strip(), f"Ausencia de tiempo representada como valor: {key}")
            resumen.append({"persona":key[0],"juego":key[1],"usos":n,"medidos":0,"ms":None,"pantalla":r["texto_visible"]})
            continue
        if medidos<n:
            cubierta=f"Tiempo medido en {medidos} de {n} partidas"
            coinciden((r.get("cobertura_visible") or "").strip()==cubierta,f"Cobertura docente incompleta: {key}")
        unidad = entero(r["unidad_ms"])
        exigir(re.fullmatch(r"\d{1,12}(?:\.\d{1,3})?",r["valor"]), f"Valor decimal no válido: {key}")
        valor = Decimal(r["valor"])
        precision = entero(r.get("decimales") or "0")
        exigir(precision<=3,"Precisión visible fuera de rango")
        exigir(unidad in (1,1000,60000), f"Unidad no admitida: {key}")
        regla = r["regla"]
        unidad_texto = {1:r"ms|milisegundos?",1000:r"s|seg|segundos?",60000:r"min|minutos?"}[unidad]
        prefijo = r"(?:<|menos de)\s*" if regla=="menor" else ""
        encabezado = (r.get("encabezado_visible") or "").strip().lower()
        numero = r"(?P<num>(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,3})?)"
        match = re.fullmatch(prefijo+numero+r"\s*(?:"+unidad_texto+r")\.?",literal)
        if not match and regla!="menor" and re.search(r"\b(?:"+unidad_texto+r")\b",encabezado):
            match = re.fullmatch(numero,literal)
        exigir(match and Decimal(match["num"].replace(",",""))==valor,
               f"La transcripción visible no expresa el valor/unidad declarados: {key}: {literal}")
        real = Decimal(ms)/unidad
        escala = Decimal(1).scaleb(-precision)
        if regla=="exacto":
            ok = ms == valor*unidad
        elif regla=="piso":
            ok = valor == real.quantize(escala,rounding=ROUND_FLOOR)
        elif regla=="cercano":
            ok = valor == real.quantize(escala,rounding=ROUND_HALF_UP)
        elif regla=="menor":
            ok = valor==1 and 0<ms<unidad
        else:
            raise ValueError(f"Regla desconocida: {regla}")
        coinciden(ok, f"Tiempo docente distinto: {key}, origen {ms} ms, pantalla {r['texto_visible']}")
        resumen.append({"persona":key[0],"juego":key[1],"usos":n,"medidos":medidos,"ms":ms,
                        "pantalla":r["texto_visible"],"encabezado":encabezado,"unidad_ms":unidad,"regla":regla,"decimales":precision})
    coinciden(vistos==set(totales), f"Faltan grupos en el panel docente: {sorted(set(totales)-vistos)}")
    return {"tipo":"cotejo-v1","personas":personas,"usos":len(base),"grupos":resumen,
            "entradas":{k:huella(v) for k,v in rutas.items()}}


def resultado(carpeta, personas, permitir):
    try:
        return comparar(carpeta, personas)
    except Desacuerdo as exc:
        if not permitir or personas!=2:
            raise
        return {"tipo":"diferencia-base-v1","personas":2,"primer_desacuerdo":str(exc),
                "entradas":{k:huella(carpeta/(k+".csv")) for k in ("origen","servidor","investigacion","docente")}}


def ubicacion(raiz, nombre):
    exigir(isinstance(nombre,str) and nombre and not Path(nombre).is_absolute(), "Usar una ruta relativa a la corrida")
    ruta = (raiz/nombre).resolve()
    exigir(ruta.is_relative_to(raiz) and ruta.is_file(), f"Evidencia ausente o externa: {nombre}")
    return ruta


def comprobar_sello(raiz, etapa, sello):
    pruebas = sello["pruebas"]
    _, claves = ETAPAS[etapa]
    exigir(sello["etapa"]==etapa and set(pruebas)==set(claves.split()), f"Claves de evidencia incorrectas en {etapa}")
    veredicto=sello["veredicto"]
    incidencia = etapa=="dos_destinos" and veredicto=="incidencia_base"
    exigir(veredicto=="verificado" or incidencia, "Veredicto desconocido o etapa pendiente")
    if etapa in ("preparacion","dos_alumnos","dos_destinos"):
        exigir(sello["version"]=="0.33.4","La línea base requiere la APK 0.33.4")
    operadores=set()
    if etapa=="dos_destinos":
        anterior=leer_json(raiz/"cierres/dos_alumnos.json")
        operadores.add(leer_json(ubicacion(raiz,anterior["pruebas"]["dictamen_alumno"]["ruta"]))["operador"].strip().casefold())
    for nombre, entrada in pruebas.items():
        ruta = ubicacion(raiz, entrada["ruta"])
        exigir(0 < ruta.stat().st_size <= MAX_EVIDENCIA, f"Evidencia vacía o fuera de presupuesto: {ruta.name}")
        exigir(huella(ruta)==entrada["sha256"], f"Evidencia alterada: {nombre}")
        if etapa=="preparacion" and nombre=="apk":
            apk=leer_json(ruta)
            exigir(apk["sha256_distribuida"]==apk["sha256_instalada"]==APK_BASE
                   and apk["modelo"].strip().lower()=="moto g14","La APK instalada o el equipo no corresponden a la línea base")
        if nombre in ("dictamen_alumno","dictamen_docente","dictamen_investigador"):
            d=leer_json(ruta)
            operador=d["operador"].strip().casefold() if isinstance(d["operador"],str) else ""
            exigir(d["rol"]==nombre.removeprefix("dictamen_") and operador
                   and operador not in operadores and operador!=sello["verificador"].strip().casefold()
                   and d["sin_codigo"] is True and d["sin_otros_dictamenes"] is True
                   and d["resultado"] in ("completado","incidencia_observada") and d["observaciones"].strip(),
                   f"Dictamen o independencia del operador sin acreditar: {nombre}")
            operadores.add(operador)
        if nombre=="cotejo":
            report = leer_json(ruta)
            expected = 2 if etapa=="dos_destinos" else 6
            exigir(report==resultado(ruta.parent,expected,incidencia) and
                   incidencia==(report.get("tipo")=="diferencia-base-v1"),"El cotejo o su clasificación no se reproduce")


def recibos(raiz, validar=False):
    presentes = set()
    for etapa,(prev,_) in ETAPAS.items():
        path = raiz/"cierres"/(etapa+".json")
        if path.is_file():
            exigir(set(prev)<=presentes, f"Cierre sin antecedente: {etapa}")
            if validar:
                comprobar_sello(raiz, etapa, leer_json(path))
            presentes.add(etapa)
    return presentes


def cerrar(raiz, etapa, manifest):
    presentes = recibos(raiz,True)
    prev, claves = ETAPAS[etapa]
    exigir(set(prev)<=presentes, f"Faltan etapas: {sorted(set(prev)-presentes)}")
    exigir(etapa not in presentes, "La etapa ya tiene cierre. Consulta estado o verificar.")
    m = leer_json(manifest)
    exigir(m["etapa"]==etapa and set(m["pruebas"])==set(claves.split()), "El manifiesto no contiene la evidencia requerida")
    exigir(all(isinstance(m.get(k),str) and m[k].strip() for k in ("version","verificador","conclusion","limites")), "Falta el dictamen, alcance o versión")
    pruebas = {}
    for k,nombre in m["pruebas"].items():
        p = ubicacion(raiz,nombre)
        exigir(0 < p.stat().st_size <= MAX_EVIDENCIA, f"Evidencia vacía o fuera de presupuesto: {nombre}")
        pruebas[k] = {"ruta":nombre,"sha256":huella(p)}
    sello = dict(m, pruebas=pruebas, utc=datetime.now(timezone.utc).isoformat())
    comprobar_sello(raiz, etapa, sello)
    fijar(raiz/"cierres"/(etapa+".json"), sello)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="accion", required=True)
    for op in ("estado","verificar","plantilla","cerrar","cotejar"):
        cmd = sub.add_parser(op)
        cmd.add_argument("carpeta",type=Path)
        if op in ("plantilla","cerrar"):
            cmd.add_argument("etapa",choices=ETAPAS)
        if op=="cerrar":
            cmd.add_argument("manifiesto",type=Path)
        if op=="cotejar":
            cmd.add_argument("--personas",type=int,choices=(2,6),required=True)
            cmd.add_argument("--salida",type=Path,required=True)
            cmd.add_argument("--registrar-diferencia-base",action="store_true")
    a = parser.parse_args()
    raiz = a.carpeta.resolve()
    if a.accion=="cotejar":
        exigir(a.salida.resolve().parent==raiz, "Guardar el cotejo junto a los cuatro CSV")
        datos=resultado(raiz,a.personas,a.registrar_diferencia_base)
        fijar(a.salida,datos)
        print(datos["tipo"])
    elif a.accion=="plantilla":
        print(json.dumps({"etapa":a.etapa,"version":"","verificador":"","veredicto":"","conclusion":"","limites":"",
                          "pruebas":dict.fromkeys(ETAPAS[a.etapa][1].split(),"")},ensure_ascii=False,indent=2))
    elif a.accion=="cerrar":
        cerrar(raiz,a.etapa,a.manifiesto)
        print("Cierre registrado.")
    else:
        hechos=recibos(raiz,True)
        print(json.dumps({"cerradas":[e for e in ETAPAS if e in hechos],
                          "incidencias_base":[e for e in hechos if leer_json(raiz/"cierres"/(e+".json"))["veredicto"]=="incidencia_base"],
                          "disponibles":[e for e,(prev,_) in ETAPAS.items() if e not in hechos and set(prev)<=hechos],
                          "completo":len(hechos)==len(ETAPAS)},ensure_ascii=False))


if __name__=="__main__":
    try:
        main()
    except (ValueError,KeyError,OSError,TypeError) as exc:
        raise SystemExit(f"Revisión pendiente: {exc}") from exc
