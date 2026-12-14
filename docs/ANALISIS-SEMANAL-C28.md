# Series semanales de caso único

## Observación y descarga

La escuela documenta autorización y asentimiento por código. El servidor incluye los registros cuyo inicio cae dentro del permiso vigente y del periodo válido de vinculación al dispositivo. El investigador abre Investigación con su propia llave, selecciona el código y el intervalo, revisa las semanas y descarga el CSV individual. Cada descarga vuelve a consultar todas las páginas de la revisión vigente. Si cambia la revisión durante la consulta, el investigador debe comenzar otra vez. Una retirada excluye el código de las próximas descargas. El protocolo del estudio rige las copias descargadas anteriormente.

El JSON conserva los registros autorizados de la consulta completa. En su primera página se incorporan el día UTC de alta de cada código autorizado y el día de consulta. El CSV recorta el intervalo solicitado a esos días. La primera y la última fecha pueden cubrir parte de un día. Medir la exposición en días completos requeriría un calendario de observación adicional. Las semanas empiezan en lunes UTC. Quien compare este archivo con un diario escolar fechado en hora local debe revisar las actividades próximas a medianoche.

### Lectura del archivo individual

| Campo o fila | Qué observa |
|---|---|
| estudio, persona, desde_permiso, corte, revision | Folio del estudio, código personal a través de los dispositivos, fecha UTC del permiso vigente y día de la consulta. Una autorización renovada abre otro periodo. La revisión identifica la configuración de permisos. Una nueva entrega del mismo día puede ampliar los datos bajo esa misma revisión. |
| semana, inicio, fin | Lunes de calendario y tramo consultado. Una misma semana puede contener varias modalidades o juegos. |
| uso | Número de partidas, terminadas y abandonadas, por juego, camino, modalidad, nivel y versión. |
| activos_ms y con_activos_ms | Suma de duración activa medida y número de partidas con esa medida. Si sólo dos de tres partidas tienen tiempo, la suma cubre dos. |
| respondidos, intentos, aciertos | Cantidades de uso según el juego y sus correspondientes coberturas. En taller, los intentos incluyen comprobaciones de modelos. |
| sin registro de uso | La consulta no contiene usos en ese tramo. La práctica offline pendiente puede aparecer en una descarga posterior. |
| sin registro de sonda | Falta una entrega de sonda en ese tramo, incluso cuando se recibió práctica. |
| sonda | Entrega individual con ID, día, semana de la forma, estado e inclusión. La forma puede jugarse en un día distinto al previsto. |
| serie, indicador, numerador_ritmo, minutos_ritmo | Clave de matriz, nivel, modalidad y configuración, versión del indicador y cantidades que lo sustentan. La serie histórica con reloj conserva su denominador de tiempo transcurrido. |
| correctas_primera, respondidos_sonda, precision | Numerador, denominador y proporción del indicador de precisión de la sonda. |

Una celda vacía representa una medición ausente. Un cero explícito en aciertos con respuestas positivas describe una actuación observada. El archivo de uso conserva las partidas y duraciones de la aplicación. La sonda y la colocación generan su propia fila de uso con juego reto, además del registro de resultado. Al sumar duración se usa sólo la primera. Una sonda sin fila de uso conserva la puntuación, con duración de uso desconocida.

La columna ms_app reúne tiempo registrado por los juegos. El subconjunto ms_medicion corresponde a usos identificados como sonda o colocación. El estudio define antes de empezar las combinaciones de juego, camino, modalidad y nivel que se consideran práctica de intervención. La plantilla ilustra Río de sumas para la edición 0.33.4. Sustituir ese ejemplo por la actividad programada y las versiones verificadas para el estudio. Las fechas de vigencia deben caer en lunes porque el archivo agrega por semana. Las demás actividades identificadas se conservan como otra práctica. Si una versión o modalidad antigua carece de equivalencia documentada, el tiempo se conserva en el total y en la columna de usos indeterminados. Cada subconjunto mantiene el número de partidas y cuántas aportan tiempo. Se trata de tiempo activo medido según cada juego. Las filas de resultado de sonda no vuelven a sumar duración.

Para confirmar cero práctica de intervención, incorporar al diseño un acta independiente que cubra la semana, con codigo, semana (lunes UTC), alcance igual a practica_de_intervencion y fuente inspeccionable. Los usos de medición pueden coexistir con esa acta. Un uso de intervención contradice el acta y exige revisión. Un uso de tipo indeterminado conserva la discrepancia abierta. El archivo de salida mantiene la duración de medición y el dato observado de exposición aunque la práctica de intervención sea cero.

El servicio publica el día de la actividad. Dentro de una fecha las posiciones del archivo y los ID no establecen el orden de las partidas. Para la misma forma de la misma serie y versión del indicador, si dos dispositivos entregaron sendas sondas semanales marcadas como válidas, se conserva la primera fecha autorizada. Ante empate en el primer día, ambas siguen en el archivo con orden indeterminado y quedan fuera del cálculo principal. Una repetición posterior, un intento incompleto, la colocación y una medición interrumpida conservan su estado. El investigador puede documentar aparte una adjudicación con evidencia independiente. La descarga asocia ambas fuentes por persona y periodo. Reconstruir qué fila de uso corresponde exactamente a qué sesión requiere una referencia verificable adicional.

La docente puede abrir en Resultados la práctica de un estudiante y desplegar **El nido por tipo de reto**. La tabla distingue respuestas trabajadas, aciertos a la primera e intentos por nivel en las sesiones conservadas. La cobertura de esa copia puede diferir del historial completo de uso del servidor.

## Diseño y comparación

Completar la [plantilla de línea base múltiple](PLANTILLA-LINEA-BASE-C28.json) antes de observar el efecto. La propuesta de laboratorio distribuye seis casos entre tres comienzos escalonados de la intervención. Para cinco casos se puede distribuir 2, 2 y 1. Para ocho, 3, 3 y 2. Registrar el lunes inicial, los lunes de transición de cada código, la última semana, la serie elegida, las condiciones de administración y el procedimiento de asignación. Si se decide aleatorizar el inicio dentro de ventanas factibles, conservar la regla y el sorteo antes de comenzar. Documentar toda desviación con fecha y motivo. El calendario de ejemplo constituye una decisión por evaluar con la escuela.

La gráfica de la página investigadora ubica las mediciones por número de forma. Para cada persona el guion produce además un SVG por lunes de calendario, con una separación en la fecha de cambio de fase. La serie y el indicador preespecificados deben coincidir. El calendario conserva semanas fuera de la descarga y tramos parciales, incluidos los días limítrofes de permiso o corte cuya hora no divulga el servidor. En este guion las semanas parciales muestran sus puntuaciones y quedan fuera del NAP primario. Las fases se asignan por la fecha observada dentro de la semana, aun cuando la forma llegue más tarde de lo programado. Las semanas fuera del intervalo autorizado sólo muestran la posición prevista en el diseño. Compare la gráfica de calendario con la de formas cuando difieran el momento previsto y el observado. Revisar nivel, tendencia y variabilidad dentro de cada fase, cambio inmediato, solapamiento, coincidencia del cambio con la introducción escalonada y consistencia entre casos. Contrastar después el patrón con minutos observados, juegos, abandonos, fidelidad, ausencias y acontecimientos concurrentes. La precisión y la dosis tienen métricas distintas a los aciertos por minuto y conservan sus propios denominadores. Una agrupación de todos los reactivos ocultaría las trayectorias y sobrerrepresentaría a quien más juega.

Como descripción por caso, NAP compara cada punto de la fase A con cada punto de B. Para un indicador cuya mejora prevista es aumentar, cuenta un punto cuando B supera A y medio punto en cada empate. Se informa el número de semanas válidas por fase y de comparaciones. Un solo valor extremo tiene efectos distintos según la longitud de la serie. La tendencia previa y la autocorrelación afectan la interpretación. La gráfica conserva huecos. Los resultados sin observaciones en una fase se informan como insuficientes.

### Guion reproducible para Python 3.11

Guardar el siguiente bloque como `analisis_semanal.py` en la carpeta privada del estudio. A su lado deben estar la plantilla completada como `diseno.json` y un CSV descargado por caso con el nombre generado por Sendero. Ejecutar `python analisis_semanal.py` desde esa carpeta. El guion genera archivos locales de resultados y conserva en cada fila el número de observaciones y su cobertura. Valores ilustrativos de la plantilla se sustituyen por los códigos y las fechas autorizadas antes del uso.

```python
import csv
import json
from datetime import date, timedelta
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, ElementTree

design = json.loads(Path("diseno.json").read_text(encoding="utf-8-sig"))
cases = design["casos"]
codes = [c["codigo"] for c in cases]
if not 5 <= len(set(codes)) == len(codes) <= 8:
    raise ValueError("El diseño necesita entre cinco y ocho códigos distintos")
if design["sentido_esperado"] != "aumenta" or design["sondas_en_periodo_parcial"] != "mostrar sin incluir en NAP":
    raise ValueError("Revisar la regla de análisis preespecificada")
start = date.fromisoformat(design["inicio_calendario_utc_lunes"])
duration = design["programacion"]["ultima_semana_propuesta"]
if start.weekday() or not isinstance(duration, int) or duration < 2:
    raise ValueError("Revisar el calendario de la serie")
end = start + timedelta(weeks=duration)
windows = []
for spec in design["reglas_de_exposicion"]:
    begin = date.fromisoformat(spec["vigente_desde_lunes"]) if spec["vigente_desde_lunes"] else start
    stop = date.fromisoformat(spec["hasta_lunes_exclusivo"]) if spec["hasta_lunes_exclusivo"] else end
    if not spec["version"] or begin.weekday() or stop.weekday() or begin >= stop:
        raise ValueError("Revisar versión y vigencia semanal de las reglas de exposición")
    for pattern in spec["practica_de_intervencion"]:
        if pattern.get("juego") not in ("camino", "rio", "taller", "mision", "juntos") or set(pattern) - {"juego", "camino", "nivel", "modalidad"}:
            raise ValueError("Revisar la definición de práctica de intervención")
    if any(ver == spec["version"] and begin < hi and stop > lo for ver, lo, hi, _ in windows):
        raise ValueError("Dos reglas de la misma versión se solapan")
    windows.append((spec["version"], begin, stop, spec["practica_de_intervencion"]))

def classify(row, monday):
    rules = next((patterns for ver, lo, hi, patterns in windows if row["version"] == ver and lo <= monday < hi), None)
    if rules is None:
        return "indeterminado"
    if row["juego"] == "reto":
        return "medicion" if row["modalidad"] in ("solo", "colocacion") else "indeterminado"
    if row["juego"] not in ("camino", "rio", "taller", "mision", "juntos"):
        return "indeterminado"
    uncertain = False
    for pattern in rules:
        if all(row[k] == str(v) for k, v in pattern.items()):
            return "intervencion"
        if all(row[k] in ("", str(v)) for k, v in pattern.items()):
            uncertain = True
    return "indeterminado" if uncertain else "otra_practica"

def totals(records):
    count = sum(int(r["partidas"]) for r in records)
    measured = sum(int(r["con_activos_ms"]) for r in records)
    ms = sum(int(r["activos_ms"]) for r in records if r["activos_ms"] != "") if measured else None
    return count, measured, ms

def calendar_svg(person, measurements, start_b):
    svg = Element("svg", xmlns="http://www.w3.org/2000/svg", viewBox="0 0 700 235", role="img")
    SubElement(svg,"title").text = "Aciertos por minuto por lunes UTC y fase de " + person
    def label(x,y,text,size="12"):
        SubElement(svg,"text",x=str(x),y=str(y),fill="#172d39",attrib={"font-size":size}).text=str(text)
    def line(x1,y1,x2,y2,color,style=None):
        attr={"x1":str(x1),"x2":str(x2),"y1":str(y1),"y2":str(y2),"stroke":color}
        if style: attr["stroke-dasharray"]=style
        SubElement(svg,"line",attr)
    dx=590/(duration-1); x=lambda i:55+dx*i
    top=max([1]+[w["ritmo"] for w in measurements if w["ritmo"] is not None])
    y=lambda value:158-(value/top)*100
    cut=x((start_b-start).days//7)-dx/2
    label(55,17,person+" · aciertos por minuto");label(55,38,"A");label(cut+5,38,"B desde "+start_b.isoformat())
    line(cut,41,cut,164,"#503487","4 3")
    for rate in [0,top]:
        line(53,y(rate),648,y(rate),"#a1adb4"); label(8,y(rate)+4,rate)
    prev=None
    for i,w in enumerate(measurements):
        if i % max(1,(duration+5)//6) == 0 or i==duration-1:label(x(i)-24,181,w["semana"][5:])
        if w["ritmo"] is None:
            prev=None
            if w["cobertura"]!="completa":label(x(i)-4,158,"×")
            continue
        px,py=x(i),y(w["ritmo"])
        if prev and prev[2]==w["fase"] and w["incluida_nap"] and prev[3]:line(prev[0],prev[1],px,py,"#216d63")
        dot=SubElement(svg,"circle",cx=str(px),cy=str(py),r="4",stroke="#165f59",fill="#165f59" if w["incluida_nap"] else "white")
        SubElement(dot,"title").text=str(w["semana"])+" · "+w["fase"]+" · "+str(w["ritmo"])+" · "+w["cobertura"]
        prev=px,py,w["fase"],w["incluida_nap"]
    label(55,203,"Lunes UTC (mes-día). ● Punto incluido en NAP. ○ Periodo parcial.")
    label(55,221,"× Semana fuera de cobertura o parcial sin punto. Los huecos conservan su semana.")
    ElementTree(svg).write("calendario-"+person+".svg",encoding="utf-8",xml_declaration=True)

weeks, results = [], []
for case in cases:
    person, series, indicator = case["codigo"], case["serie"], case["indicador"]
    if not person or any(c not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-" for c in person):
        raise ValueError("Código de caso no apto para nombre de archivo")
    start_b = date.fromisoformat(case["desde_B"])
    if start_b.weekday() or not start < start_b < end or not series or not indicator:
        raise ValueError("Falta la serie, el indicador o el lunes de transición de " + person)
    with Path("sendero-semanas-"+person+".csv").open(encoding="utf-8-sig",newline="") as f:
        rows=list(csv.DictReader(f))
    if not rows or any(r["persona"]!=person or r["estudio"]!=design["folio_estudio"] or r["esquema"]!="sendero.semanal.v1" for r in rows):
        raise ValueError("El CSV del caso no corresponde al diseño")
    if len({(r["revision"],r["desde_permiso"],r["corte"]) for r in rows})!=1:
        raise ValueError("El CSV mezcla extracciones")
    by_week={}
    for r in rows:by_week.setdefault(r["semana"],[]).append(r)
    docs={}
    for a in design["ausencias_de_practica_confirmadas"]:
        if a["codigo"]!=person:continue
        if a.get("alcance")!="practica_de_intervencion" or not a.get("fuente") or a["semana"] in docs:
            raise ValueError("Se necesita un acta inequívoca por persona y semana")
        docs[a["semana"]]=a["fuente"]
    phases={"A":[],"B":[]}; individual=[]
    for i in range(duration):
        day=start+timedelta(weeks=i); key=day.isoformat(); last=(day+timedelta(days=6)).isoformat()
        group=by_week.get(key,[]); phase="A" if day<start_b else "B"
        spans={(r["inicio"],r["fin"]) for r in group}
        if len(spans)>1:raise ValueError("Límites semanales inconsistentes")
        lo,hi=next(iter(spans),("",""))
        if group and not key<=lo<=hi<=last:raise ValueError("Límites fuera de la semana")
        boundary=group and any(lo<=group[0][k]<=hi for k in ("desde_permiso","corte"))
        coverage="fuera de cobertura" if not group else "parcial" if lo!=key or hi!=last or boundary else "completa"
        uses=[r for r in group if r["clase"]=="uso"]
        probes=[r for r in group if r["clase"]=="sonda"]
        points=[r for r in probes if r["serie"]==series and r["indicador"]==indicator and r["inclusion"]=="incluida" and r["ritmo"]!=""]
        value=float(points[0]["ritmo"]) if len(points)==1 else None
        included=value is not None and coverage=="completa"
        if included:phases[phase].append(value)
        obs={"codigo":person,"semana":key,"fase":phase,"cobertura":coverage,"desde_visible":lo,"hasta_visible":hi,
             "estado_sonda":"fuera de cobertura" if not group else "varias formas elegibles" if len(points)>1 else "medida" if value is not None else "sin punto elegible" if probes else "sin sonda",
             "dia_sonda":points[0]["dia"] if value is not None else None,"semana_forma":points[0]["semana_forma"] if value is not None else None,
             "ritmo":value,"incluida_nap":included,"sondas_recibidas":len(probes) if group else None}
        partition={k:[] for k in ("medicion","intervencion","otra_practica","indeterminado")}
        for r in uses:partition[classify(r,day)].append(r)
        for label, bucket in {"app":uses,**partition}.items():
            count, measured, ms=totals(bucket) if group else (None,None,None)
            obs["partidas_"+label]=count; obs["con_ms_"+label]=measured; obs["ms_"+label]=ms
        evidence=docs.get(key)
        if evidence and partition["intervencion"]:raise ValueError("Acta contradictoria: "+person+" "+key)
        if not group:exposure="fuera de cobertura"
        elif partition["intervencion"]:exposure="práctica observada"
        elif partition["indeterminado"]:exposure="actividad de tipo indeterminado" 
        elif evidence:
            exposure="sin práctica de intervención confirmada";obs["ms_intervencion"]=0
        else:exposure="sin uso identificado como intervención"
        obs["estado_intervencion"]=exposure;obs["fuente_acta"]=evidence if group else None
        individual.append(obs)
    a,b=phases["A"],phases["B"];pairs=len(a)*len(b)
    wins=sum(y>x for x in a for y in b);ties=sum(y==x for x in a for y in b)
    results.append([person,series,indicator,len(a),len(b),pairs,wins,ties,(wins+0.5*ties)/pairs if pairs else None])
    weeks.extend(individual);calendar_svg(person,individual,start_b)

with open("semanas-por-fase.csv","w",encoding="utf-8-sig",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=list(weeks[0]));writer.writeheader();writer.writerows(weeks)
with open("nap-por-caso.csv","w",encoding="utf-8-sig",newline="") as f:
    writer=csv.writer(f);writer.writerow(["codigo","serie","indicador","n_A","n_B","pares","favorables","empates","NAP"]);writer.writerows(results)
```

Ejemplo de control aritmético. Para A = [2, 4] y B = [4, 6], tres de las cuatro comparaciones favorecen a B y una empata. NAP = 0.875. Una semana sin sonda no agrega un punto al denominador. Para ampliar el análisis a Tau-U se debe preespecificar qué variante y qué ajuste de tendencia se emplearán. La diferencia media estandarizada entre casos requiere suficientes observaciones por fase y una definición de la variabilidad entre casos acorde con el diseño. Un modelo por respuesta requiere reconstruir con validez las respuestas anidadas en sesión y persona, las condiciones de medición y la dependencia temporal. La simulación de seis casos sirve para verificar las transformaciones y el circuito de entrega. Las afirmaciones sobre aprendizaje infantil requieren observación del piloto.
