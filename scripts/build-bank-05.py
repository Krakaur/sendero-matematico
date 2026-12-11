"""Banco de razonamiento 0.5.0 (C24). Fuente editorial determinista, sin red ni modelos en tiempo de ejecución.

Corrige los hallazgos de docs/C23-AUDITORIA-RAZONAMIENTO.md:
- clasificación con el vocabulario de la SEP (agregar, juntar, quitar, parte desconocida, completar,
  cantidad inicial desconocida, comparar, igualar; grupos, reparto, agrupamiento, residuo; fracciones,
  tiempo, contorno y superficie, datos);
- distractores diagnósticos: cada opción incorrecta lleva el error que la produce (campo «diagnosis»);
- lengua: concordancia, punto decimal, léxico de México, lenguaje incluyente, ningún enunciado empieza con cifra;
- vacíos de la NEM: cantidad inicial desconocida, residuo, fracciones con nombre y notación, recta,
  tiempo con minutos y a. m./p. m., tablas, pictogramas y moda.

Las versiones 0.3.0 y 0.4.0 no se modifican: siguen en el juego para validar informes anteriores.
Uso: python3 scripts/build-bank-05.py
"""
import collections, hashlib, json, pathlib, random, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
VERSION = "0.5.0"
PER_LEVEL = 8  # situaciones distintas por plantilla y nivel

# Errores que el docente puede leer. Clave estable → texto para el informe.
DIAGNOSIS = {
    "inversa": "Usó la operación contraria",
    "dato": "Eligió un número del enunciado sin operar",
    "calculo": "Error de cálculo cercano",
    "paso": "Resolvió solo uno de los pasos",
    "suma": "Sumó cantidades que no debían sumarse",
    "todos": "Usó un dato que la pregunta no pide",
    "orden": "Invirtió el orden de los números",
    "operacion": "Eligió una operación que no corresponde",
    "residuo": "Confundió el cociente con lo que sobra",
    "redondeo": "No tomó en cuenta lo que sobra",
    "exacta": "Supuso que no sobra nada",
    "perimetro-area": "Confundió contorno y superficie",
    "lados": "Sumó solo algunos lados",
    "escala": "No aplicó el valor de cada dibujo",
    "moda": "Eligió una categoría que no es la más frecuente",
    "aditivo": "Usó una suma donde la relación es proporcional",
    "base10": "Calculó el tiempo como si una hora tuviera 100 minutos",
    "ampm": "Confundió a. m. y p. m.",
    "mediodia": "Contó el tiempo solo hasta el mediodía",
    "minutos": "Contó mal los minutos",
    "fraccion-invertida": "Invirtió numerador y denominador",
    "parte-parte": "Comparó una parte con la otra parte, no con el total",
    "complemento": "Calculó la parte que no se pide",
    "marcas": "Contó marcas en lugar de partes",
    "unitaria": "Calculó solo una de las partes",
    "valor-posicional": "Confundió decenas y unidades",
    "acarreo": "Olvidó llevar al sumar décimos",
    "decimal": "Sumó los décimos como si fueran enteros",
    "patron-salto": "Aplicó un salto distinto al del patrón",
    "patron-sentido": "Siguió el patrón en sentido contrario",
    "patron-suma": "Sumó donde el patrón multiplica",
    "ya-dado": "Pidió un dato que el enunciado ya da",
    "pregunta": "Confundió lo que se pregunta con un dato",
    "irrelevante": "Eligió un dato que no sirve para responder",
    "igual-todo": "Supuso que contorno y superficie cambian juntos",
    "largo": "Supuso que el rectángulo más largo es mayor",
    "otro-numero": "Eligió el otro número comparado",
    "grupo": "Contó un grupo de más o de menos",
    "sin-convertir": "No convirtió 60 minutos en una hora",
}

NUMW = {1: "un", 2: "dos", 3: "tres", 4: "cuatro", 5: "cinco", 6: "seis", 7: "siete", 8: "ocho", 9: "nueve", 10: "diez"}
DEN = {2: ("medio", "medios"), 3: ("tercio", "tercios"), 4: ("cuarto", "cuartos"), 5: ("quinto", "quintos"), 6: ("sexto", "sextos"),
       7: ("séptimo", "séptimos"), 8: ("octavo", "octavos"), 9: ("noveno", "novenos"), 10: ("décimo", "décimos")}


def P(n, sing, plur):
    return f"{n} {sing if n == 1 else plur}"


def frac_words(k, d):
    if d == 2 and k == 1:
        return "un medio"
    return f"{NUMW[k]} {DEN[d][0] if k == 1 else DEN[d][1]}"


def frac_label(k, d):
    return f"{k}/{d} ({frac_words(k, d)})" if d in DEN and k in NUMW else f"{k}/{d}"


ORD = {1: "primera", 2: "segunda", 3: "tercera", 4: "cuarta", 5: "quinta", 6: "sexta", 7: "séptima"}


def portion(k, d):
    """Cómo se dice dentro de una oración: «la mitad», «un tercio», «tres cuartos»."""
    return "la mitad" if (k, d) == (1, 2) else frac_words(k, d)


def clock(h24, m):
    h12 = h24 % 12 or 12
    return f"{h12}:{m:02d} {'a. m.' if h24 < 12 else 'p. m.'}"


def duration(h, m):
    parts = []
    if h:
        parts.append(P(h, "hora", "horas"))
    if m:
        parts.append(P(m, "minuto", "minutos"))
    return " y ".join(parts) if parts else "0 minutos"


def dec(tenths):
    return f"{tenths // 10}.{tenths % 10}"


def numeric(answer, cands):
    out, diag = [], {}
    for v, code in cands:
        if isinstance(v, int) and 0 <= v <= 2500 and v != answer and v not in out:
            out.append(v)
            diag[str(v)] = code
        if len(out) == 3:
            break
    k = 1
    while len(out) < 3:
        for v in (answer + k, answer - k):
            if len(out) < 3 and v >= 0 and v != answer and v not in out:
                out.append(v)
                diag[str(v)] = "calculo"
        k += 1
    return sorted(out + [answer]), diag


def labeled(correct, cands):
    labels, diag = [correct], {}
    for text, code in cands:
        if text not in labels:
            labels.append(text)
            diag[str(len(labels) - 1)] = code
        if len(labels) == 4:
            break
    assert len(labels) == 4, (correct, cands)
    return labels, diag


FAMILIES = []


def family(key, dimension, levels, hint):
    def register(fn):
        FAMILIES.append(dict(key=key, dimension=dimension, levels=levels, hint=hint, make=fn, texts=fn.texts))
        return fn
    return register


def texts(*rows):
    """Cada fila: (texto, contexto, opciones). opciones: transfer, kind, levels, ranges."""
    def deco(fn):
        fn.texts = [dict(text=t, context=c, **(o or {})) for t, c, o in rows]
        return fn
    return deco


R = lambda lo, hi: (lo, hi)

# ───────────────────────────── Suma y resta ─────────────────────────────


@family("agregar", "Agregar", [1, 2], "Empieza con lo que había y agrega lo que llega.")
@texts(
    ("En la lancha hay {a} cajas de pescado. Suben {b} cajas más. ¿Cuántas cajas hay ahora en la lancha?", "mar", None),
    ("Itzel tenía {a} canicas y su hermano le regaló {b}. ¿Cuántas canicas tiene ahora?", "casa", None),
    ("En la milpa ya brotaron {a} plantas. Esta semana brotaron {b} más. ¿Cuántas plantas han brotado en total?", "campo", None),
    ("El autobús de la comunidad lleva {a} personas. En la siguiente parada suben {b} y no baja nadie. ¿Cuántas personas lleva ahora?", "comunidad", None),
    ("En el estante había {a} libros. La biblioteca recibió {b} libros nuevos y los colocó ahí. ¿Cuántos libros hay ahora en el estante?", "biblioteca", None),
    ("Un equipo lleva {a} puntos en el torneo. En el último partido gana {b} puntos más. ¿Con cuántos puntos termina?", "deporte", dict(transfer=True)),
)
def agregar(rng, level, t):
    a, b = (rng.randint(2, 9), rng.randint(2, 9)) if level == 1 else (rng.randint(12, 45), rng.randint(5, 30))
    ans = a + b
    opts, diag = numeric(ans, [(abs(a - b), "inversa"), (a, "dato"), (b, "dato"), (ans + 1, "calculo")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"A lo que había se le agrega lo que llega: {a} + {b} = {ans}.")


@family("juntar", "Juntar", [1, 2], "Las dos partes juntas forman el total.")
@texts(
    ("En una mesa hay {a} gises blancos y en otra hay {b} gises de colores. ¿Cuántos gises hay entre las dos mesas?", "escuela", None),
    ("En el grupo hay {a} niñas y {b} niños. ¿Cuántas personas hay en el grupo?", "escuela", None),
    ("En el corral hay {a} gallinas y {b} patos. ¿Cuántas aves hay en el corral?", "campo", None),
    ("Para la feria se hicieron {a} tamales de rajas y {b} de frijol. ¿Cuántos tamales se hicieron?", "cocina", None),
    ("En la playa, Rosa encontró {a} conchas blancas y {b} conchas rosas. ¿Cuántas conchas encontró?", "mar", None),
    ("En el tianguis, un puesto vende {a} mangos y otro vende {b}. ¿Cuántos mangos venden entre los dos puestos?", "tienda", dict(transfer=True)),
)
def juntar(rng, level, t):
    a, b = (rng.randint(2, 9), rng.randint(2, 9)) if level == 1 else (rng.randint(11, 40), rng.randint(8, 35))
    ans = a + b
    opts, diag = numeric(ans, [(abs(a - b), "inversa"), (max(a, b), "dato"), (min(a, b), "dato"), (ans - 1, "calculo")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Las dos partes forman el total: {a} + {b} = {ans}.")


@family("quitar", "Quitar", [1, 2], "Empieza con lo que había y quita lo que se va.")
@texts(
    ("Había {a} tortillas en el tortillero. En la comida se comieron {b}. ¿Cuántas tortillas quedan?", "cocina", None),
    ("La cooperativa tenía {a} redes. Prestó {b} a otra comunidad. ¿Cuántas redes le quedan?", "mar", None),
    ("En la caja hay {a} gises. Durante la semana se usan {b}. ¿Cuántos gises quedan en la caja?", "escuela", None),
    ("Un costal tenía {a} elotes. Se vendieron {b} en el tianguis. ¿Cuántos elotes quedan en el costal?", "tienda", None),
    ("En el árbol había {a} pájaros. Se fueron volando {b}. ¿Cuántos pájaros siguen en el árbol?", "campo", None),
    ("Mateo tenía {a} pesos y gastó {b} en una libreta. ¿Cuántos pesos le quedan?", "tienda", dict(transfer=True)),
)
def quitar(rng, level, t):
    if level == 1:
        a = rng.randint(5, 10); b = rng.randint(2, a - 2)
    else:
        a = rng.randint(20, 60); b = rng.randint(6, a - 5)
    ans = a - b
    opts, diag = numeric(ans, [(a + b, "inversa"), (b, "dato"), (a, "dato"), (ans + 1, "calculo")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"De lo que había se quita lo que se va: {a} − {b} = {ans}.")


@family("parte", "Parte desconocida", [2, 3], "Conoces el total y una parte. Busca la otra parte.")
@texts(
    ("En el salón hay {total} sillas; de ellas, {a} son azules y las demás son verdes. ¿Cuántas sillas son verdes?", "escuela", None),
    ("En la huerta hay {total} plantas entre jitomates y chiles. Hay {a} plantas de jitomate. ¿Cuántas plantas de chile hay?", "campo", None),
    ("Una bolsa tiene {total} canicas rojas y azules. Las rojas son {a}. ¿Cuántas canicas azules hay?", "casa", None),
    ("En el taller de música y en el de pintura hay {total} estudiantes; cada estudiante está en un solo taller. En música hay {a}. ¿Cuántos estudiantes hay en pintura?", "escuela", None),
    ("La lancha regresó con {total} pescados entre huachinangos y robalos. Hay {a} huachinangos. ¿Cuántos robalos hay?", "mar", None),
    ("En el librero hay {total} libros de cuentos y de ciencia. Los de cuentos son {a}. ¿Cuántos libros de ciencia hay?", "biblioteca", dict(transfer=True)),
)
def parte(rng, level, t):
    total = rng.randint(12, 30) if level == 2 else rng.randint(31, 99)
    a = rng.randint(3, total - 3)
    ans = total - a
    opts, diag = numeric(ans, [(total + a, "inversa"), (a, "dato"), (total, "dato"), (ans + 1, "calculo")])
    return dict(v=dict(total=total, a=a), a=total, b=a, answer=ans, options=opts, diagnosis=diag,
                explanation=f"El total es {total} y una parte es {a}: {total} − {a} = {ans}. Comprueba: {a} + {ans} = {total}.")


@family("completar", "Completar", [1, 2, 3], "Busca cuánto falta para llegar a la cantidad final.")
@texts(
    ("Necesitamos {total} vasos para la fiesta y ya tenemos {a}. ¿Cuántos vasos faltan?", "casa", None),
    ("El álbum tiene espacio para {total} estampas y ya hay {a} pegadas. ¿Cuántas estampas faltan para llenarlo?", "casa", None),
    ("Una planta medía {a} centímetros y ahora mide {total}. ¿Cuántos centímetros creció?", "campo", dict(ranges={3: (30, 90)})),
    ("Para comprar un balón de {total} pesos, Citlali ya juntó {a}. ¿Cuántos pesos le faltan?", "tienda", None),
    ("La lancha llevaba {a} cajas. Después de cargar más, lleva {total}. ¿Cuántas cajas cargaron?", "mar", None),
    ("En la biblioteca había {a} libros. Llegó una donación y ahora hay {total}. Nadie se llevó libros. ¿Cuántos libros donaron?", "biblioteca", dict(transfer=True)),
)
def completar(rng, level, t):
    lo, hi = t.get("ranges", {}).get(level, {1: (6, 10), 2: (15, 30), 3: (35, 99)}[level])
    total = rng.randint(lo, hi)
    a = rng.randint(2, total - 2)
    ans = total - a
    opts, diag = numeric(ans, [(total + a, "inversa"), (total, "dato"), (a, "dato"), (ans - 1, "calculo")])
    return dict(v=dict(total=total, a=a), a=a, b=total, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Desde {a} hasta {total} faltan {ans}: {a} + {ans} = {total}. También puedes calcular {total} − {a}.")


@family("inicio", "Cantidad inicial desconocida", [2, 3, 4], "No sabes cuánto había al principio. Piensa al revés: deshaz el cambio.")
@texts(
    ("Por la mañana había algunas sillas en el patio. Trajeron {b} más y ahora hay {total}. ¿Cuántas sillas había al principio?", "escuela", dict(kind="sube")),
    ("Itzel tenía algunas estampas. Le regalaron {b} y ahora tiene {total}. ¿Cuántas estampas tenía antes?", "casa", dict(kind="sube")),
    ("Saúl tenía dinero ahorrado. Gastó {b} pesos y le quedaron {rest}. ¿Cuántos pesos tenía antes de gastar?", "tienda", dict(kind="baja")),
    ("Una lancha salió con varias bolsas de hielo. Usaron {b} y regresaron con {rest}. ¿Cuántas bolsas de hielo llevaban al salir?", "mar", dict(kind="baja")),
    ("En un costal había algunos elotes. Agregamos {b} y ahora hay {total}. ¿Cuántos elotes había antes?", "campo", dict(kind="sube")),
    ("Un grupo tenía varias hojas de colores. Usó {b} para un mural y le quedan {rest}. ¿Cuántas hojas tenía al principio?", "escuela", dict(kind="baja", transfer=True)),
)
def inicio(rng, level, t):
    lo, hi = {2: (3, 15), 3: (10, 45), 4: (25, 90)}[level]
    start, b = rng.randint(lo, hi), rng.randint(lo, hi)
    if t["kind"] == "sube":
        total = start + b
        opts, diag = numeric(start, [(total + b, "inversa"), (total, "dato"), (b, "dato"), (start + 1, "calculo")])
        expl = f"Al principio había una cantidad; se agregaron {b} y se llegó a {total}. Se deshace el cambio: {total} − {b} = {start}."
        return dict(v=dict(b=b, total=total), a=total, b=b, answer=start, options=opts, diagnosis=diag, explanation=expl)
    rest = start - b if start > b else None
    if not rest or rest < 2:
        return None
    opts, diag = numeric(start, [(rest - b if rest > b else b - rest, "inversa"), (rest, "dato"), (b, "dato"), (start - 1, "calculo")])
    expl = f"Se usaron {b} y quedaron {rest}. Antes de usar había lo que quedó más lo que se usó: {rest} + {b} = {start}."
    return dict(v=dict(b=b, rest=rest), a=rest, b=b, answer=start, options=opts, diagnosis=diag, explanation=expl)


@family("comparar", "Comparar", [1, 2, 3], "Empareja las dos cantidades. Lo que queda sin pareja es la diferencia.")
@texts(
    ("Ana tiene {big} canicas y Leo tiene {small}. ¿Cuántas canicas más tiene Ana que Leo?", "casa", None),
    ("Un árbol de mango mide {big} metros y un limonero mide {small}. ¿Cuántos metros más alto es el árbol de mango?", "campo", dict(ranges={1: (3, 10), 2: (6, 18), 3: (8, 25)})),
    ("En la carrera, el equipo verde hizo {big} puntos y el amarillo {small}. ¿Por cuántos puntos ganó el equipo verde?", "deporte", None),
    ("El lunes vinieron {small} personas al taller y el martes vinieron {big}. ¿Cuántas personas menos vinieron el lunes?", "comunidad", None),
    ("Una lancha pescó {big} kilogramos y otra pescó {small}. ¿Cuántos kilogramos más pescó la primera?", "mar", None),
    ("Xóchitl leyó {big} páginas y Emiliano leyó {small}. ¿Cuántas páginas menos leyó Emiliano?", "biblioteca", dict(transfer=True)),
)
def comparar(rng, level, t):
    lo, hi = t.get("ranges", {}).get(level, {1: (5, 10), 2: (15, 40), 3: (40, 99)}[level])
    big = rng.randint(max(lo, 5), hi)
    small = rng.randint(2, big - 2)
    ans = big - small
    opts, diag = numeric(ans, [(big + small, "suma"), (big, "dato"), (small, "dato"), (ans + 1, "calculo")])
    return dict(v=dict(big=big, small=small), a=big, b=small, answer=ans, options=opts, diagnosis=diag,
                explanation=f"La diferencia entre {big} y {small} es {big} − {small} = {ans}.")


@family("igualar", "Igualar", [2, 3], "Busca cuánto hay que agregar a la cantidad menor para que sea igual a la mayor.")
@texts(
    ("Mara tiene {big} estampas y Saúl tiene {small}. ¿Cuántas estampas le faltan a Saúl para tener las mismas que Mara?", "casa", None),
    ("Un costal tiene {big} elotes y otro tiene {small}. ¿Cuántos elotes hay que poner en el segundo para que tenga los mismos que el primero?", "campo", None),
    ("La fila de la izquierda tiene {big} sillas y la de la derecha tiene {small}. ¿Cuántas sillas hay que agregar a la derecha para que las dos filas queden iguales?", "escuela", dict(ranges={3: (20, 40)})),
    ("Una cubeta tiene {small} litros de agua y otra tiene {big}. ¿Cuántos litros hay que agregar a la primera para que las dos tengan lo mismo?", "casa", dict(ranges={2: (8, 20), 3: (12, 20)})),
    ("Iker juntó {small} pesos y Citlali juntó {big}. ¿Cuántos pesos más necesita Iker para tener lo mismo que Citlali?", "tienda", dict(transfer=True)),
)
def igualar(rng, level, t):
    lo, hi = t.get("ranges", {}).get(level, {2: (10, 30), 3: (30, 99)}[level])
    big = rng.randint(lo, hi)
    small = rng.randint(3, big - 2)
    ans = big - small
    opts, diag = numeric(ans, [(big + small, "suma"), (big, "dato"), (small, "dato"), (ans - 1, "calculo")])
    return dict(v=dict(big=big, small=small), a=big, b=small, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Para llegar de {small} a {big} faltan {ans}: {small} + {ans} = {big}.")


# ─────────────────────── Multiplicación y división ───────────────────────


@family("grupos", "Grupos iguales", [2, 3, 4], "Hay grupos del mismo tamaño. Cuenta cuántos grupos hay y cuánto tiene cada uno.")
@texts(
    ("En la tienda hay {a} paquetes con {b} jabones cada uno. ¿Cuántos jabones hay?", "tienda", None),
    ("En la milpa hay {a} surcos con {b} plantas en cada surco. ¿Cuántas plantas hay?", "campo", None),
    ("Cada lancha lleva {b} personas. Salen {a} lanchas llenas. ¿Cuántas personas salen al mar?", "mar", dict(maxb=6)),
    ("Una libreta cuesta {b} pesos. ¿Cuánto cuestan {a} libretas iguales?", "tienda", None),
    ("Para el festival se forman {a} equipos de {b} estudiantes. ¿Cuántos estudiantes participan?", "escuela", None),
    ("En cada charola caben {b} panes. Se hornearon {a} charolas llenas. ¿Cuántos panes se hornearon?", "cocina", dict(transfer=True)),
)
def grupos(rng, level, t):
    ma, mb = {2: (5, 5), 3: (9, 9), 4: (10, 12)}[level]
    a, b = rng.randint(2, ma), rng.randint(2, min(mb, t.get("maxb", 99)))
    ans = a * b
    opts, diag = numeric(ans, [(a + b, "suma"), (ans + b, "grupo"), (ans - b, "grupo"), (b, "dato")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Son {a} grupos de {b}: {a} × {b} = {ans}.")


@family("repartir", "Reparto en partes iguales", [2, 3, 4], "Reparte el total en partes iguales. Comprueba con una multiplicación.")
@texts(
    ("Repartimos {product} galletas en {a} platos, la misma cantidad en cada uno. ¿Cuántas galletas van en cada plato?", "cocina", None),
    ("La cooperativa reparte {product} kilogramos de pescado entre {a} familias por partes iguales. ¿Cuántos kilogramos recibe cada familia?", "mar", None),
    ("Se acomodan {product} libros en {a} repisas, con la misma cantidad en cada una. ¿Cuántos libros van en cada repisa?", "biblioteca", None),
    ("Un grupo de {a} amigas y amigos comparte {product} mandarinas por igual. ¿Cuántas mandarinas recibe cada quien?", "casa", None),
    ("Una cuerda de {product} metros se corta en {a} pedazos iguales. ¿Cuántos metros mide cada pedazo?", "campo", dict(maxp=60)),
    ("En {a} días se leen {product} páginas, la misma cantidad cada día. ¿Cuántas páginas se leen al día?", "biblioteca", dict(transfer=True)),
)
def repartir(rng, level, t):
    ma, mb = {2: (5, 5), 3: (9, 9), 4: (10, 12)}[level]
    a, b = rng.randint(2, ma), rng.randint(2, mb)
    product = a * b
    if product > t.get("maxp", 999):
        return None
    opts, diag = numeric(b, [(product - a, "operacion"), (a, "dato"), (b + 1, "calculo"), (product, "dato")])
    return dict(v=dict(a=a, product=product), a=product, b=a, answer=b, options=opts, diagnosis=diag,
                explanation=f"{product} ÷ {a} = {b}. Comprueba: {a} × {b} = {product}.")


@family("agrupar", "Agrupamiento", [2, 3, 4], "Averigua cuántas veces cabe un grupo en el total.")
@texts(
    ("Tenemos {product} huevos y en cada cartón caben {b}. ¿Cuántos cartones llenamos?", "cocina", None),
    ("Hay {product} plantas y se siembran {b} en cada surco. ¿Cuántos surcos se forman?", "campo", None),
    ("Cada equipo necesita {b} balones. Hay {product} balones. ¿Para cuántos equipos alcanza?", "deporte", None),
    ("Una cinta de {product} centímetros se corta en trozos de {b} centímetros. ¿Cuántos trozos salen?", "escuela", None),
    ("Con {product} pesos se compran paletas de {b} pesos cada una. ¿Cuántas paletas se pueden comprar?", "tienda", None),
    ("En la lancha se acomodan {product} cajas en filas de {b}. ¿Cuántas filas se forman?", "mar", dict(transfer=True)),
)
def agrupar(rng, level, t):
    ma, mb = {2: (5, 5), 3: (9, 9), 4: (12, 10)}[level]
    a, b = rng.randint(2, ma), rng.randint(2, mb)
    product = a * b
    opts, diag = numeric(a, [(product - b, "operacion"), (b, "dato"), (a + 1, "calculo"), (product, "dato")])
    return dict(v=dict(b=b, product=product), a=product, b=b, answer=a, options=opts, diagnosis=diag,
                explanation=f"Caben {a} grupos de {b}: {product} ÷ {b} = {a}, porque {a} × {b} = {product}.")


@family("residuo", "División con residuo", [3, 4], "Reparte y fíjate si sobra algo. ¿La pregunta es por lo que se llena, por lo que sobra o por lo que se necesita?")
@texts(
    ("Hay {total} huevos y en cada cartón caben {b}. ¿Cuántos cartones se llenan completos?", "cocina", dict(kind="completos")),
    ("Se guardan {total} lápices en cajas de {b} y se llenan todas las cajas posibles. ¿Cuántos lápices quedan fuera de las cajas?", "escuela", dict(kind="sobran")),
    ("En cada lancha caben {b} personas. ¿Cuántas lanchas se necesitan para llevar a {total} personas?", "mar", dict(kind="necesarios")),
    ("Con {total} pesos se compran cuadernos de {b} pesos cada uno. ¿Cuántos cuadernos se pueden comprar?", "tienda", dict(kind="completos")),
    ("Se reparten {total} canicas entre {b} niñas y niños; cada quien recibe la misma cantidad, la mayor posible. ¿Cuántas canicas sobran?", "casa", dict(kind="sobran")),
    ("Para la excursión van {total} estudiantes y en cada camioneta caben {b}. ¿Cuántas camionetas se necesitan para que nadie se quede?", "escuela", dict(kind="necesarios", transfer=True)),
)
def residuo(rng, level, t):
    b = rng.randint(3, 6) if level == 3 else rng.randint(4, 9)
    q = rng.randint(2, 9) if level == 3 else rng.randint(5, 12)
    r = rng.randint(1, b - 1)
    total = b * q + r
    base = f"{total} ÷ {b} = {q} y {'sobra' if r == 1 else 'sobran'} {r}, porque {b} × {q} = {b * q} y {total} − {b * q} = {r}."
    kind = t["kind"]
    if kind == "completos":
        ans, cands, tail = q, [(q + 1, "redondeo"), (r, "residuo"), (q - 1, "calculo")], f" Se completan {q}; lo que sobra no alcanza para otro."
    elif kind == "sobran":
        ans, cands, tail = r, [(q, "residuo"), (0, "exacta"), (b - r, "calculo")], ""
    else:
        ans, cands, tail = q + 1, [(q, "redondeo"), (r, "residuo"), (q + 2, "calculo")], f" Con {q} no alcanza para {P(r, 'persona más', 'personas más')}; se necesita una más: {q + 1}."
    opts, diag = numeric(ans, cands)
    return dict(v=dict(total=total, b=b), a=total, b=b, answer=ans, options=opts, diagnosis=diag, explanation=base + tail)


@family("dos_pasos", "Dos pasos", [3, 4], "Resuelve primero una parte de la situación y luego usa ese resultado.")
@texts(
    ("Hay {a} cajas con {b} lápices cada una. Se prestan {c} lápices. ¿Cuántos lápices quedan en las cajas?", "escuela", dict(kind="grupos-quita")),
    ("Se sembraron {a} surcos con {b} semillas cada uno y no brotaron {c} semillas. ¿Cuántas semillas brotaron?", "campo", dict(kind="grupos-quita")),
    ("Cada bolsa de dulces trae {r} de tamarindo y {s} de cacahuate. ¿Cuántos dulces hay en {n} bolsas?", "tienda", dict(kind="suma-grupos")),
    ("En cada mesa se sientan {r} niñas y {s} niños. ¿Cuántas personas se sientan en {n} mesas?", "escuela", dict(kind="suma-grupos")),
    ("Compramos {n} cuadernos de {p} pesos y pagamos con un billete de {M} pesos. ¿Cuántos pesos nos dan de cambio?", "tienda", dict(kind="cambio")),
    ("Una lancha trae {a} hieleras con {b} pescados en cada una. En el muelle venden {c} pescados. ¿Cuántos pescados quedan?", "mar", dict(kind="grupos-quita", transfer=True)),
)
def dos_pasos(rng, level, t):
    kind = t["kind"]
    if kind == "grupos-quita":
        a, b = rng.randint(2, 6 if level == 3 else 9), rng.randint(3, 8 if level == 3 else 12)
        c = rng.randint(2, a * b - 2)
        if c in (a, b):
            return None
        ans = a * b - c
        opts, diag = numeric(ans, [(a * b, "paso"), (a * b + c, "inversa"), (a * (b - c) if b > c else -1, "operacion"), (ans - 1, "calculo")])
        return dict(v=dict(a=a, b=b, c=c), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"Primero el total: {a} × {b} = {a * b}. Después se quitan {c}: {a * b} − {c} = {ans}.")
    if kind == "suma-grupos":
        r, s, n = rng.randint(2, 6), rng.randint(2, 6), rng.randint(3, 6 if level == 3 else 9)
        if r == s:
            return None
        ans = (r + s) * n
        opts, diag = numeric(ans, [(r * n + s, "paso"), (r + s + n, "suma"), (r * s * n, "operacion"), (ans + n, "calculo")])
        return dict(v=dict(r=r, s=s, n=n), a=r + s, b=n, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"En cada grupo hay {r} + {s} = {r + s}. Son {n} grupos: {r + s} × {n} = {ans}.")
    n, p = rng.randint(2, 5), rng.randint(6, 25 if level == 3 else 45)
    M = next(m for m in (50, 100, 200, 500) if m > n * p + 4)
    ans = M - n * p
    opts, diag = numeric(ans, [(n * p, "paso"), (M - p, "paso"), (M + n * p, "inversa"), (ans + 10, "calculo")])
    return dict(v=dict(n=n, p=p, M=M), a=n * p, b=M, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Primero lo que se paga: {n} × {p} = {n * p}. El cambio es {M} − {n * p} = {ans}.")


# ─────────────────────────────── Fracciones ───────────────────────────────


@family("fraccion", "Fracciones", [3, 4], "Una fracción habla de partes iguales de un total. Fíjate en cuántas partes se divide y cuántas se toman.")
@texts(
    ("Hay {total} naranjas en la canasta y {frase} de ellas se reparten en el recreo. ¿Cuántas naranjas se reparten?", "escuela", dict(kind="unitaria")),
    ("Un listón mide {total} centímetros. Se usa {frase} del listón para un moño. ¿Cuántos centímetros se usan?", "casa", dict(kind="unitaria")),
    ("Una tortilla se parte en {d} pedazos iguales y Rosa se come {k}. ¿Qué parte de la tortilla se comió?", "cocina", dict(kind="nombrar")),
    ("Una barra de amaranto se divide en {d} partes iguales y se comen {k}. ¿Qué fracción de la barra se comieron?", "cocina", dict(kind="nombrar")),
    ("En una recta numérica, el tramo del 0 al 1 está dividido en {d} partes iguales. Luma está en la {ord} marca después del 0. ¿Qué número corresponde a ese lugar?", "escuela", dict(kind="recta")),
    ("En la escuela hay {total} estudiantes y {kfrase} del total llegan caminando. ¿Cuántos estudiantes llegan caminando?", "escuela", dict(kind="varias", levels=[4])),
    ("De los {total} metros de un camino, ya se pavimentó {frase}. ¿Cuántos metros se pavimentaron?", "comunidad", dict(kind="unitaria", transfer=True)),
    ("Un garrafón de {total} litros está lleno hasta {kfrase} de su capacidad. ¿Cuántos litros de agua tiene?", "casa", dict(kind="varias", levels=[4], transfer=True)),
)
def fraccion(rng, level, t):
    dens = [2, 3, 4, 8] if level == 3 else [3, 4, 5, 6, 8, 10]
    kind = t["kind"]
    if kind in ("unitaria", "varias"):
        d = rng.choice(dens)
        k = 1 if kind == "unitaria" else rng.randint(2, d - 1)
        unit = rng.randint(2, 9 if level == 3 else 12)
        total = d * unit
        if t["context"] == "casa" and kind == "varias" and total > 20:
            return None
        ans = k * unit
        cands = [(unit, "unitaria")] if k > 1 else []
        cands += [(total - ans, "complemento"), (total - d, "operacion"), (d, "dato"), (ans + 1, "calculo")]
        opts, diag = numeric(ans, cands)
        expl = f"{portion(1, d).capitalize()} de {total} es {total} ÷ {d} = {unit}." + (f" Como son {frac_words(k, d)}, {k} × {unit} = {ans}." if k > 1 else "")
        return dict(v=dict(total=total, frase=portion(1, d), kfrase=portion(k, d)), a=total, b=d, answer=ans, options=opts, diagnosis=diag, explanation=expl)
    if kind == "nombrar":
        d = rng.choice([3, 4, 5, 6, 8] if level == 3 else [5, 6, 8, 10])
        k = rng.randint(2, d - 1)
        if 2 * k == d:
            return None
        labels, diag = labeled(frac_label(k, d), [(frac_label(d, k), "fraccion-invertida"), (frac_label(k, d - k) if d - k >= 2 else frac_label(1, d), "parte-parte" if d - k >= 2 else "calculo"), (frac_label(d - k, d), "complemento"), (frac_label(k, d + 1), "marcas")])
        return dict(v=dict(d=d, k=k), a=k, b=d, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                    explanation=f"El todo tiene {d} partes iguales y se toman {k}: {frac_label(k, d)}.")
    d = rng.choice([3, 4, 5, 6, 8])
    k = rng.randint(1, d - 1)
    if k == 1:
        return None
    third = (frac_label(k + 1, d), "calculo") if k + 1 < d else (frac_label(k - 1, d), "calculo")
    labels, diag = labeled(frac_label(k, d), [(frac_label(k, d + 1), "marcas"), (frac_label(d, k), "fraccion-invertida"), third])
    return dict(v=dict(d=d, k=k, ord=ORD[k]), a=k, b=d, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                explanation=f"Del 0 al 1 hay {d} partes iguales; cada una es {frac_label(1, d)}. La marca {k} está a {k} partes del 0: {frac_label(k, d)}.")


# ──────────────────────────────── Medición ────────────────────────────────


@family("tiempo", "Tiempo", [2, 3, 4], "Cuenta primero las horas completas y después los minutos. Una hora tiene 60 minutos.")
@texts(
    ("La tienda abre a las {inicio} y cierra a las {fin}. ¿Cuánto tiempo está abierta?", "tienda", dict(kind="horas", levels=[2])),
    ("La lancha sale a pescar a las {inicio} y regresa a las {fin}. ¿Cuánto tiempo pasa en el mar?", "mar", dict(kind="horas", levels=[2])),
    ("La clase de música empieza a las {inicio} y dura {dur}. ¿A qué hora termina?", "escuela", dict(kind="termina", levels=[3, 4])),
    ("La función empieza a las {inicio} y termina a las {fin}. ¿Cuánto dura?", "comunidad", dict(kind="duracion", levels=[3, 4])),
    ("El pan entra al horno a las {inicio} y se hornea durante {dur}. ¿A qué hora sale?", "cocina", dict(kind="termina", levels=[3, 4])),
    ("¿Cuántos minutos hay en {dur}?", "escuela", dict(kind="minutos", levels=[4])),
    ("Un partido empieza a las {inicio} y termina a las {fin}. ¿Cuánto tiempo dura?", "deporte", dict(kind="horas", levels=[2], transfer=True)),
    ("El viaje en autobús a la ciudad sale a las {inicio} y llega a las {fin}. ¿Cuánto dura el viaje?", "comunidad", dict(kind="duracion", levels=[3, 4], transfer=True)),
)
def tiempo(rng, level, t):
    kind = t["kind"]
    if kind == "horas":
        h1 = rng.randint(6, 11)
        h2 = rng.randint(h1 + 2, 18)
        ans = h2 - h1
        naive = h1 + (h2 % 12 or 12)
        if naive == ans:
            return None
        cands = [(duration(12 - h1, 0), "mediodia")] if h2 > 12 else []
        cands += [(duration(naive, 0), "suma"), (duration(ans + 1, 0), "calculo"), (duration(ans - 1, 0), "calculo"), (duration(ans + 2, 0), "calculo")]
        labels, diag = labeled(duration(ans, 0), cands)
        return dict(v=dict(inicio=clock(h1, 0), fin=clock(h2, 0)), a=h1, b=h2, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                    explanation=f"De las {clock(h1, 0)} a las {clock(h2, 0)} pasan {duration(ans, 0)}." + (" Primero se cuenta hasta el mediodía y luego desde ahí." if h2 > 12 else ""))
    if kind in ("termina", "duracion"):
        step = 15 if level == 3 else 5
        h1, m1 = rng.randint(7, 10 if t["context"] != "comunidad" else 17), rng.randrange(0, 60, step)
        dmin = rng.randrange(30 if level == 3 else 35, 120 if level == 3 else 150, step)
        dh, dm = divmod(dmin, 60)
        end = h1 * 60 + m1 + dmin
        h2, m2 = divmod(end, 60)
        if h2 >= 12 and h1 < 12 or h2 > 22 or dm == 0 or m1 + dm < 60 or m1 + dm >= 100:
            return None  # sin cruzar el mediodía y con cambio de hora por los minutos
        if kind == "termina":
            wrong_base = (m1 + dm)  # escribió los minutos sin convertir: 9:75
            labels, diag = labeled(clock(h2, m2), [(f"{(h1 + dh) % 12 or 12}:{wrong_base:02d} {'a. m.' if h1 < 12 else 'p. m.'}", "sin-convertir"),
                                                   (clock(h2 + 1, m2) if h2 + 1 < 24 else clock(h2 - 1, m2), "calculo"),
                                                   (clock(h2, m2).replace("a. m.", "p. m.") if h2 < 12 else clock(h2, m2).replace("p. m.", "a. m."), "ampm")])
            return dict(v=dict(inicio=clock(h1, m1), dur=duration(dh, dm)), a=h1 * 60 + m1, b=dmin, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                        explanation=f"Al juntar {m1} y {dm} minutos se forman {m1 + dm} minutos, que son una hora" + (f" y {P(m1 + dm - 60, 'minuto', 'minutos')}" if m1 + dm > 60 else " exacta") + f". Por eso de las {clock(h1, m1)} se llega a las {clock(h2, m2)}.")
        # duración entre dos horas: el error típico resta como si fueran números decimales
        naive_h, naive_m = h2 - h1, m2 - m1
        if naive_m >= 0:
            return None
        wrong = f"{naive_h - 1} {'hora' if naive_h - 1 == 1 else 'horas'} y {100 + naive_m} minutos" if naive_h - 1 else f"{100 + naive_m} minutos"
        labels, diag = labeled(duration(dh, dm), [(wrong, "base10"), (duration(dh + 1, dm), "calculo"), (duration(dh, 60 - dm) if 60 - dm != dm else duration(dh, dm + 5), "minutos"), (duration(dh, dm + 10), "minutos"), (duration(dh + 1, 0), "calculo")])
        return dict(v=dict(inicio=clock(h1, m1), fin=clock(h2, m2)), a=h1 * 60 + m1, b=end, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                    explanation=(f"De las {clock(h1, m1)} a las {clock(h1 + dh, m1)} {'pasa' if dh == 1 else 'pasan'} {duration(dh, 0)}. " if dh else "")
                    + f"De las {clock(h1 + dh, m1)} a las {clock(h2, 0)} pasan {P(60 - m1, 'minuto', 'minutos')}"
                    + (f", y de ahí a las {clock(h2, m2)}, {P(m2, 'minuto', 'minutos')} más" if m2 else "")
                    + f". En total, {duration(dh, dm)}.")
    h, m = rng.randint(1, 3), rng.randrange(5, 60, 5)
    ans = 60 * h + m
    opts, diag = numeric(ans, [(100 * h + m, "base10"), (60 * h, "paso"), (h + m, "suma"), (ans + 10, "calculo")])
    return dict(v=dict(dur=duration(h, m)), a=h, b=m, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Cada hora tiene 60 minutos: {h} × 60 = {60 * h}. Se suman los {m} minutos: {60 * h} + {m} = {ans}.")


@family("contorno", "Contorno y superficie", [3, 4], "El contorno es la medida de toda la orilla. Suma todos los lados.")
@texts(
    ("Un huerto rectangular mide {a} metros de largo y {b} metros de ancho. ¿Cuántos metros de malla se necesitan para rodearlo?", "campo", dict(ranges=(5, 20))),
    ("Una tarjeta rectangular mide {a} centímetros de largo y {b} de ancho. ¿Cuántos centímetros mide su contorno?", "escuela", dict(ranges=(8, 20))),
    ("Un corral rectangular mide {a} metros de largo y {b} de ancho. ¿Cuántos metros de alambre se necesitan para darle una vuelta completa?", "campo", dict(ranges=(6, 25))),
    ("Se pone un listón alrededor de un cuadro rectangular de {a} centímetros de largo y {b} de ancho. ¿Cuántos centímetros de listón se usan?", "casa", dict(ranges=(10, 40))),
    ("Un terreno cuadrado mide {a} metros por lado. ¿Cuántos metros mide su contorno?", "campo", dict(ranges=(5, 25), square=True)),
    ("Una cancha rectangular mide {a} metros de largo y {b} metros de ancho. Si corres por toda la orilla una vez, ¿cuántos metros recorres?", "deporte", dict(ranges=(15, 30), transfer=True)),
)
def contorno(rng, level, t):
    lo, hi = t["ranges"]
    a = rng.randint(lo, hi if level == 4 else (lo + hi) // 2 + 2)
    b = a if t.get("square") else rng.randint(max(2, a // 3), a - 1)
    ans = 2 * (a + b)
    if a * b == ans:
        return None
    cands = [(a * b, "perimetro-area"), (a + b, "lados"), (2 * a + b, "lados")] if not t.get("square") else [(a * a, "perimetro-area"), (2 * a, "lados"), (3 * a, "lados")]
    opts, diag = numeric(ans, cands)
    expl = f"El contorno suma los cuatro lados: {a} + {b} + {a} + {b} = {ans}." if not t.get("square") else f"El cuadrado tiene cuatro lados iguales: 4 × {a} = {ans}."
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag, explanation=expl)


@family("superficie", "Contorno y superficie", [3, 4], "La superficie se mide contando cuadrados: cuántas filas hay y cuántos cuadrados tiene cada fila.")
@texts(
    ("El piso de un salón se cubrió con {a} filas de {b} losetas cuadradas. ¿Cuántas losetas se usaron?", "escuela", None),
    ("En una hoja cuadriculada se pinta un rectángulo de {a} cuadritos de largo y {b} de ancho. ¿Cuántos cuadritos quedan pintados?", "escuela", None),
    ("Una pared tiene {a} filas de {b} azulejos. ¿Cuántos azulejos tiene la pared?", "casa", None),
    ("Un patio rectangular mide {a} metros de largo y {b} de ancho. ¿Cuántos metros cuadrados mide su superficie?", "comunidad", None),
    ("Un huerto se divide en cuadros de un metro por lado: {a} cuadros de largo y {b} de ancho. ¿Cuántos cuadros hay para sembrar?", "campo", dict(transfer=True)),
)
def superficie(rng, level, t):
    a = rng.randint(4, 9 if level == 3 else 15)
    b = rng.randint(2, a - 1)
    ans = a * b
    if ans == 2 * (a + b):
        return None
    opts, diag = numeric(ans, [(2 * (a + b), "perimetro-area"), (a + b, "suma"), (ans - b, "calculo")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Son {a} filas de {b} cuadrados: {a} × {b} = {ans}. Se cuentan cuadrados, no la orilla.")


@family("contraste", "Contorno y superficie", [4], "Calcula por separado el contorno y la superficie de cada figura antes de comparar.")
@texts(
    ("Un huerto mide {a1} metros por {b1} metros y otro mide {a2} metros por {b2} metros. ¿Qué afirmación es verdadera?", "campo", None),
    ("Se dibujan dos rectángulos en la cuadrícula: uno de {a1} por {b1} cuadritos y otro de {a2} por {b2}. ¿Qué afirmación es verdadera?", "escuela", None),
    ("Dos corrales rectangulares miden {a1} por {b1} metros y {a2} por {b2} metros. ¿Qué afirmación es verdadera?", "campo", dict(transfer=True)),
)
def contraste(rng, level, t):
    a1, b1 = rng.randint(3, 12), rng.randint(2, 8)
    a2, b2 = rng.randint(3, 12), rng.randint(2, 8)
    a1, b1 = max(a1, b1), min(a1, b1)
    a2, b2 = max(a2, b2), min(a2, b2)
    if (a1, b1) == (a2, b2):
        return None
    same_area, same_per = a1 * b1 == a2 * b2, a1 + b1 == a2 + b2
    if same_area == same_per:
        return None
    longer = f"{a1} por {b1}" if a1 > a2 else f"{a2} por {b2}"
    if same_area:
        labels, diag = labeled("Tienen la misma superficie y distinto contorno", [("Tienen el mismo contorno y distinta superficie", "perimetro-area"), ("Tienen la misma superficie y el mismo contorno", "igual-todo"), (f"El de {longer} tiene más superficie", "largo")])
        expl = f"Superficies: {a1} × {b1} = {a1 * b1} y {a2} × {b2} = {a2 * b2}, iguales. Contornos: {2 * (a1 + b1)} y {2 * (a2 + b2)}, distintos."
    else:
        labels, diag = labeled("Tienen el mismo contorno y distinta superficie", [("Tienen la misma superficie y distinto contorno", "perimetro-area"), ("Tienen la misma superficie y el mismo contorno", "igual-todo"), (f"El de {longer} tiene más contorno", "largo")])
        expl = f"Contornos: {2 * (a1 + b1)} y {2 * (a2 + b2)}, iguales. Superficies: {a1} × {b1} = {a1 * b1} y {a2} × {b2} = {a2 * b2}, distintas."
    return dict(v=dict(a1=a1, b1=b1, a2=a2, b2=b2), a=a1 * b1, b=a2 * b2, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag, explanation=expl)


# ─────────────────────────────── Datos ───────────────────────────────

TABLES = [
    ("frutas favoritas del grupo", ["mango", "plátano", "sandía", "guayaba"]),
    ("medios para llegar a la escuela", ["caminando", "en bicicleta", "en lancha", "en camioneta"]),
    ("animales del rancho", ["gallinas", "cabras", "vacas", "burros"]),
    ("pesca del día", ["huachinango", "robalo", "pargo", "jurel"]),
    ("juegos favoritos del recreo", ["fútbol", "canicas", "trompo", "lotería"]),
]


@family("datos", "Datos", [1, 2, 3, 4], "Lee con cuidado qué categorías pide la pregunta. No siempre se usan todos los datos.")
@texts(
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuántas personas eligieron {c1} o {c2}?", "escuela", dict(kind="suma", levels=[1, 2], table=0)),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuántos pescados hay entre {c1} y {c2}?", "mar", dict(kind="suma", levels=[1, 2], table=3)),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuál es la moda, es decir, la categoría que más se repite?", "escuela", dict(kind="moda", levels=[2, 3], table=1)),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuál es la moda, es decir, la categoría que más se repite?", "campo", dict(kind="moda", levels=[2, 3], table=2)),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuántas personas más eligieron {c1} que {c2}?", "escuela", dict(kind="diferencia", levels=[2, 3], table=4)),
    ("En un pictograma, cada dibujo de árbol vale {s} árboles. En la fila de la escuela hay {k} dibujos. ¿Cuántos árboles plantó la escuela?", "comunidad", dict(kind="picto", levels=[3, 4])),
    ("En un pictograma, cada dibujo de pez vale {s} pescados. En la fila del lunes hay {k} dibujos. ¿Cuántos pescados se registraron el lunes?", "mar", dict(kind="picto", levels=[3, 4])),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuál es la moda, es decir, la categoría que más se repite?", "escuela", dict(kind="moda", levels=[2, 3, 4], table=4, transfer=True)),
    ("En un pictograma, cada dibujo de libro vale {s} libros. En la fila de marzo hay {k} dibujos. ¿Cuántos libros se prestaron en marzo?", "biblioteca", dict(kind="picto", levels=[3, 4], transfer=True)),
    ("En la tabla de {tema} se anotó: {lista}. ¿Cuántos animales hay entre {c1} y {c2}?", "campo", dict(kind="suma", levels=[1, 2], table=2, transfer=True)),
)
def datos(rng, level, t):
    kind = t["kind"]
    if kind == "picto":
        s = rng.choice([2, 5, 10] if level == 3 else [3, 4, 5, 10])
        k = rng.randint(3, 8)
        ans = s * k
        opts, diag = numeric(ans, [(k, "escala"), (k + s, "suma"), (ans + s, "calculo"), (ans - s, "calculo")])
        return dict(v=dict(s=s, k=k), a=k, b=s, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"Cada dibujo vale {s}. Hay {k} dibujos: {k} × {s} = {ans}.")
    tema, cats = TABLES[t["table"]]
    hi = {1: 9, 2: 20, 3: 40, 4: 60}[level]
    vals = rng.sample(range(2, hi + 1), 4)
    order = list(range(4))
    rng.shuffle(order)
    lista = "; ".join(f"{cats[i]}, {vals[i]}" for i in order)
    v = dict(tema=tema, lista=lista)
    if kind == "moda":
        top = max(range(4), key=lambda i: vals[i])
        low = min(range(4), key=lambda i: vals[i])
        first = order[0] if order[0] != top else order[1]
        rest = [i for i in range(4) if i not in (top, low, first)]
        cands = [(cats[low], "moda"), (cats[first], "moda")] + [(cats[i], "moda") for i in rest] + [(cats[i], "moda") for i in range(4) if i != top]
        labels, diag = labeled(cats[top].capitalize(), [(c.capitalize(), code) for c, code in cands])
        return dict(v=v, a=vals[top], b=4, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                    explanation=f"La moda es la categoría con el número mayor: {cats[top]}, con {vals[top]}.")
    i, j = rng.sample(range(4), 2)
    others = [x for x in range(4) if x not in (i, j)]
    v |= dict(c1=cats[i], c2=cats[j])
    if kind == "suma":
        ans = vals[i] + vals[j]
        opts, diag = numeric(ans, [(ans + vals[others[0]], "todos"), (sum(vals), "todos"), (vals[i], "dato"), (ans + 1, "calculo")])
        return dict(v=v, a=vals[i], b=vals[j], answer=ans, options=opts, diagnosis=diag,
                    explanation=f"Solo se suman las dos categorías que pide la pregunta: {vals[i]} + {vals[j]} = {ans}.")
    if vals[i] < vals[j]:
        i, j = j, i
        v |= dict(c1=cats[i], c2=cats[j])
    ans = vals[i] - vals[j]
    opts, diag = numeric(ans, [(vals[i] + vals[j], "suma"), (vals[i], "dato"), (vals[j], "dato"), (ans + 1, "calculo")])
    return dict(v=v, a=vals[i], b=vals[j], answer=ans, options=opts, diagnosis=diag,
                explanation=f"La diferencia es {vals[i]} − {vals[j]} = {ans}.")


# ────────────────────────────── Patrones ──────────────────────────────


@family("patron", "Patrones", [1, 2, 3, 4], "Mira cómo cambia cada número respecto al anterior y sigue haciendo lo mismo.")
@texts(
    ("En el camino hay piedras numeradas: {s}. ¿Qué número tendrá la siguiente piedra?", "campo", dict(kinds=["sube"])),
    ("Luma salta en la recta numérica y cae en {s}. Si sigue saltando igual, ¿en qué número caerá después?", "escuela", dict(kinds=["sube", "baja"])),
    ("Las casas de una calle tienen los números {s}. ¿Qué número tiene la casa que sigue?", "comunidad", dict(kinds=["sube"])),
    ("En la cuenta regresiva de la feria se ven los números {s}. ¿Cuál sigue?", "comunidad", dict(kinds=["baja"])),
    ("Completa la serie: {s}. ¿Qué número va en el espacio vacío?", "escuela", dict(kinds=["hueco"], levels=[2, 3, 4])),
    ("Una planta duplica cada semana sus hojas nuevas: {s}. Si sigue igual, ¿cuántas hojas nuevas tendrá la semana siguiente?", "campo", dict(kinds=["multiplica"], levels=[4])),
    ("Una tira de papel tiene números que cambian siempre de la misma forma: {s}. ¿Qué número sigue?", "escuela", dict(kinds=["sube", "baja", "multiplica"], transfer=True)),
)
def patron(rng, level, t):
    kinds = [k for k in t["kinds"] if not (k == "baja" and level == 1) and not (k == "multiplica" and level < 4)]
    if not kinds:
        kinds = ["sube"]
    kind = rng.choice(kinds)
    if kind == "multiplica":
        start, r = rng.randint(1, 5), (2 if t["context"] == "campo" else rng.choice([2, 3]))
        seq = [start * r ** i for i in range(4)]
        ans = seq[3]
        opts, diag = numeric(ans, [(seq[2] + (seq[2] - seq[1]), "patron-suma"), (seq[2] + r, "patron-suma"), (ans + seq[0], "calculo")])
        return dict(v=dict(s=", ".join(map(str, seq[:3]))), a=start, b=r, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"Cada número se multiplica por {r}: {seq[2]} × {r} = {ans}.")
    step = rng.randint(2, 5) if level <= 2 else rng.choice([3, 4, 5, 6, 10, 15, 25])
    start = rng.randint(1, 12) if level <= 2 else rng.randint(10, 60)
    if start % step == 0:
        start += 1
    if kind == "baja":
        start = start + 5 * step
        seq = [start - step * i for i in range(5)]
    else:
        seq = [start + step * i for i in range(5)]
    if kind == "hueco":
        shown = f"{seq[0]}, {seq[1]}, ___, {seq[3]}"
        ans = seq[2]
        opts, diag = numeric(ans, [(seq[1] + 1, "patron-salto"), (seq[3] + step, "patron-salto"), (ans + 1, "calculo")])
        return dict(v=dict(s=shown), a=start, b=step, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"Cada número cambia {step}: {seq[1]} + {step} = {ans}, y {ans} + {step} = {seq[3]}.")
    ans = seq[3]
    last = seq[2]
    sign = -1 if kind == "baja" else 1
    opts, diag = numeric(ans, [(last - sign * step, "patron-sentido"), (last + sign, "patron-salto"), (last + sign * 2 * step, "patron-salto"), (ans + 1, "calculo")])
    word = "baja" if kind == "baja" else "sube"
    return dict(v=dict(s=", ".join(map(str, seq[:3]))), a=start, b=step, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Cada número {word} {step}: {last} {'−' if kind == 'baja' else '+'} {step} = {ans}.")


# ─────────────────────── Información y representación ───────────────────────


@family("suficiente", "Información suficiente", [2, 3, 4], "Separa lo que ya sabes de lo que necesitas para responder.")
@texts(
    ("Hay {a} cajas iguales con lápices, pero no se dice cuántos lápices tiene cada caja. ¿Qué dato falta para saber cuántos lápices hay en total?", "escuela", dict(kind="por-grupo", obj=("Cuántos lápices", "caja", "Cuántas cajas"))),
    ("Cada bolsa trae {b} naranjas, pero no se dice cuántas bolsas compraron. ¿Qué dato falta para saber cuántas naranjas compraron?", "tienda", dict(kind="grupos", obj=("naranjas", "bolsa", "bolsas"))),
    ("La cooperativa va a repartir {p} kilogramos de pescado por partes iguales. ¿Qué dato falta para saber cuánto recibe cada familia?", "mar", dict(kind="reparto")),
    ("Hay {a} bolsas con {b} canicas en cada una. ¿Qué se necesita para saber cuántas canicas hay?", "casa", dict(kind="completo")),
    ("Mara tiene {a} estampas y Saúl tiene algunas más que ella. ¿Qué dato falta para saber cuántas estampas tienen entre los dos?", "casa", dict(kind="aditivo")),
    ("En el vivero hay {a} filas iguales de plantas, pero no se dice cuántas plantas tiene cada fila. ¿Qué dato falta para saber cuántas plantas hay?", "campo", dict(kind="por-grupo", obj=("Cuántas plantas", "fila", "Cuántas filas"), transfer=True)),
)
def suficiente(rng, level, t):
    kind = t["kind"]
    a = rng.randint(*{2: (3, 9), 3: (10, 20), 4: (21, 40)}[level])
    b = rng.randint(*{2: (3, 9), 3: (10, 16), 4: (17, 30)}[level])
    if kind == "por-grupo":
        obj, g, gs = t["obj"]
        labels, diag = labeled(f"{obj} hay en cada {g}", [(f"{gs} hay", "ya-dado"), (f"{obj} hay en total", "pregunta"), (f"Cuánto cuesta cada {g}", "irrelevante")])
        expl = f"Ya se sabe que son {a} {gs.split()[1]}. Para multiplicar falta saber {obj.lower()} hay en cada {g}."
    elif kind == "grupos":
        obj, g, gs = t["obj"]
        labels, diag = labeled(f"Cuántas {gs} compraron", [(f"Cuántas {obj} trae cada {g}", "ya-dado"), (f"Cuántas {obj} compraron", "pregunta"), (f"Cuánto pesa cada {g}", "irrelevante")])
        expl = f"Ya se sabe que cada {g} trae {b}. Falta saber cuántas {gs} hay para multiplicar."
    elif kind == "reparto":
        p = a * b
        labels, diag = labeled("Entre cuántas familias se reparte", [("Cuántos kilogramos hay para repartir", "ya-dado"), ("Cuánto recibe cada familia", "pregunta"), ("A qué hora llegaron las lanchas", "irrelevante")])
        expl = f"Ya se sabe que son {p} kilogramos. Para repartir en partes iguales falta saber entre cuántas familias."
        return dict(v=dict(p=p), a=p, b=0, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag, explanation=expl)
    elif kind == "completo":
        labels, diag = labeled(f"Nada más: basta multiplicar {a} × {b}", [(f"Saber cuántas bolsas hay", "ya-dado"), (f"Sumar {a} + {b}", "suma"), ("Saber de qué color son las canicas", "irrelevante")])
        expl = f"Los datos alcanzan: son {a} bolsas de {b}, y {a} × {b} = {a * b}."
    else:
        labels, diag = labeled("Cuántas estampas más tiene Saúl", [("Cuántas estampas tiene Mara", "ya-dado"), ("Cuántas estampas tienen entre los dos", "pregunta"), ("Cuántos años tiene Saúl", "irrelevante")])
        expl = f"Se sabe que Mara tiene {a}. Sin saber cuántas más tiene Saúl, no se puede calcular lo que tiene él ni el total."
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag, explanation=expl)


@family("operacion", "Elegir la operación", [1, 2, 3, 4], "Antes de calcular, piensa qué ocurre en la situación: ¿se agrega, se quita, se repite o se reparte?")
@texts(
    ("Reúnes {a} semillas de una bolsa y {b} de otra. ¿Qué operación da el total de semillas?", "campo", dict(kind="agregar")),
    ("De {t} fichas guardas {b} en una caja. ¿Qué operación da las fichas que quedan fuera?", "casa", dict(kind="quitar")),
    ("Hay {a} mesas con {b} vasos en cada una. ¿Qué operación da todos los vasos?", "cocina", dict(kind="grupos", levels=[2, 3, 4])),
    ("Se reparten {p} galletas entre {a} niñas y niños por igual. ¿Qué operación da lo que recibe cada quien?", "cocina", dict(kind="reparto", levels=[3, 4])),
    ("Iker tenía algunas canicas, ganó {b} y ahora tiene {t}. ¿Qué operación da las canicas que tenía al principio?", "casa", dict(kind="inicio", levels=[2, 3, 4])),
    ("Una lancha trajo {big} pescados y otra {small}. ¿Qué operación dice cuántos pescados más trajo la primera?", "mar", dict(kind="comparar", transfer=True)),
)
def operacion(rng, level, t):
    hi = {1: 9, 2: 20, 3: 50, 4: 99}[level]
    a, b = rng.randint(2, hi), rng.randint(2, hi)
    if a == b:
        return None
    kind = t["kind"]
    if kind == "agregar":
        L = labeled(f"{a} + {b}", [(f"{max(a, b)} − {min(a, b)}", "inversa"), (f"{a} × {b}", "operacion"), (f"{a} ÷ {b}", "operacion")])
        expl, v = f"Se reúnen dos cantidades: {a} + {b} = {a + b}.", dict(a=a, b=b)
    elif kind == "quitar":
        tt, b = max(a, b) + 2, min(a, b)
        L = labeled(f"{tt} − {b}", [(f"{tt} + {b}", "inversa"), (f"{b} − {tt}", "orden"), (f"{tt} ÷ {b}", "operacion")])
        expl, v = f"Se quita una parte del total: {tt} − {b} = {tt - b}.", dict(t=tt, b=b)
    elif kind == "grupos":
        a, b = rng.randint(2, 9), rng.randint(2, 9)
        if a == b:
            return None
        L = labeled(f"{a} × {b}", [(f"{a} + {b}", "suma"), (f"{a} ÷ {b}", "inversa"), (f"{a} − {b}" if a > b else f"{b} − {a}", "operacion")])
        expl, v = f"Se repite {a} veces la misma cantidad: {a} × {b} = {a * b}.", dict(a=a, b=b)
    elif kind == "reparto":
        a, q = rng.randint(2, 9), rng.randint(2, 9)
        p = a * q
        L = labeled(f"{p} ÷ {a}", [(f"{p} × {a}", "inversa"), (f"{a} ÷ {p}", "orden"), (f"{p} − {a}", "operacion")])
        expl, v = f"Se reparte en partes iguales: {p} ÷ {a} = {q}.", dict(p=p, a=a)
    elif kind == "inicio":
        tt, b = max(a, b) + 3, min(a, b)
        L = labeled(f"{tt} − {b}", [(f"{tt} + {b}", "inversa"), (f"{b} − {tt}", "orden"), (f"{tt} × {b}", "operacion")])
        expl, v = f"Para saber cuántas tenía, se deshace lo que ganó: {tt} − {b} = {tt - b}. La palabra «ganó» no siempre significa sumar.", dict(t=tt, b=b)
    else:
        big, small = max(a, b), min(a, b)
        L = labeled(f"{big} − {small}", [(f"{big} + {small}", "suma"), (f"{small} − {big}", "orden"), (f"{big} ÷ {small}", "operacion")])
        expl, v = f"Se busca la diferencia: {big} − {small} = {big - small}.", dict(big=big, small=small)
    labels, diag = L
    return dict(v=v, a=a, b=b, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag, explanation=expl)


# ─────────────────────────────── Números ───────────────────────────────


@family("posicion", "Valor posicional", [2, 3], "Cada decena son diez unidades y cada centena son cien.")
@texts(
    ("Para la feria se empacaron {a} bolsas de diez dulces y quedaron {b} dulces sueltos. ¿Cuántos dulces hay?", "comunidad", dict(levels=[2])),
    ("La cooperativa tiene {a} cajas con diez pescados cada una y {b} pescados sueltos. ¿Cuántos pescados tiene?", "mar", dict(levels=[2])),
    ("En la papelería hay {c} paquetes de cien hojas, {a} paquetes de diez y {b} hojas sueltas. ¿Cuántas hojas hay?", "tienda", dict(levels=[3], cientos=True)),
    ("Un número tiene {a} decenas y {b} unidades. ¿Qué número es?", "escuela", dict(levels=[2])),
    ("En el almacén hay {c} costales de cien elotes, {a} rejas de diez y {b} elotes sueltos. ¿Cuántos elotes hay?", "campo", dict(levels=[3], cientos=True)),
    ("En el tianguis se vendieron {a} manojos de diez rábanos y {b} rábanos sueltos. ¿Cuántos rábanos se vendieron?", "tienda", dict(levels=[2], transfer=True)),
)
def posicion(rng, level, t):
    a, b = rng.randint(2, 9), rng.randint(2, 9)
    if a == b:
        return None
    if t.get("cientos"):
        c = rng.randint(2, 9)
        ans = 100 * c + 10 * a + b
        opts, diag = numeric(ans, [(100 * c + 10 * b + a, "valor-posicional"), (c + a + b, "suma"), (ans + 10, "calculo")])
        return dict(v=dict(a=a, b=b, c=c), a=10 * a + b, b=c, answer=ans, options=opts, diagnosis=diag,
                    explanation=f"{c} centenas son {100 * c}, {a} decenas son {10 * a} y quedan {b} unidades: {100 * c} + {10 * a} + {b} = {ans}.")
    ans = 10 * a + b
    opts, diag = numeric(ans, [(10 * b + a, "valor-posicional"), (a + b, "suma"), (ans + 10, "calculo")])
    return dict(v=dict(a=a, b=b), a=a, b=b, answer=ans, options=opts, diagnosis=diag,
                explanation=f"{a} decenas son {10 * a}; con {b} unidades más son {ans}.")


@family("comparacion", "Valor posicional", [2], "Compara primero las decenas. Si son iguales, compara las unidades.")
@texts(
    ("Dos rutas miden {x} y {y} metros. ¿Cuántos metros mide la ruta más corta?", "comunidad", dict(want="min")),
    ("Una cooperativa vendió {x} kilogramos de pescado el lunes y {y} el martes. ¿Cuál fue la cantidad mayor?", "mar", dict(want="max")),
    ("En dos cajas hay {x} y {y} gises. ¿Cuántos gises tiene la caja que tiene más?", "escuela", dict(want="max")),
    ("Dos equipos juntaron {x} y {y} tapas. ¿Cuántas tapas juntó el equipo que juntó menos?", "escuela", dict(want="min", transfer=True)),
)
def comparacion(rng, level, t):
    d1, d2 = rng.sample(range(1, 10), 2)
    x = 10 * d1 + d2
    y = 10 * d2 + d1 if rng.random() < 0.5 else 10 * d1 + rng.choice([n for n in range(10) if n != d2])
    if x == y:
        return None
    ans = min(x, y) if t["want"] == "min" else max(x, y)
    other = max(x, y) if t["want"] == "min" else min(x, y)
    opts, diag = numeric(ans, [(other, "otro-numero"), (int(str(ans)[::-1]) if ans % 10 else ans + 1, "valor-posicional"), (ans + 10, "calculo")])
    word = "menor" if t["want"] == "min" else "mayor"
    return dict(v=dict(x=x, y=y), a=x, b=y, answer=ans, options=opts, diagnosis=diag,
                explanation=f"Entre {x} y {y}, el {word} es {ans}: se comparan primero las decenas y luego las unidades.")


@family("decimal", "Números decimales", [3, 4], "Suma décimos con décimos y enteros con enteros. Diez décimos forman un entero.")
@texts(
    ("Para un moño se usan {x} metros de listón rojo y {y} metros de listón azul. ¿Cuántos metros de listón se usan?", "casa", dict(w=1)),
    ("Una cubeta tiene {x} litros de agua y se agregan {y} litros. ¿Cuántos litros tiene ahora?", "casa", dict(w=8)),
    ("Una niña camina {x} kilómetros a la escuela y {y} kilómetros más hasta la casa de su abuela. ¿Cuántos kilómetros camina en total?", "comunidad", dict(w=2)),
    ("Un pescado pesa {x} kilogramos y otro pesa {y} kilogramos. ¿Cuántos kilogramos pesan juntos?", "mar", dict(w=5, transfer=True)),
)
def decimal(rng, level, t):
    top = min(t["w"], 3) if level == 3 else t["w"]
    wa, wb = rng.randint(0, top), rng.randint(0, top)
    ta, tb = rng.randint(2, 9), rng.randint(2, 9)
    if ta + tb < 10:
        return None  # siempre con décimos que completan un entero
    x, y = 10 * wa + ta, 10 * wb + tb
    s = x + y
    labels, diag = labeled(dec(s), [(f"{wa + wb}.{ta + tb}", "decimal"), (dec(s - 10), "acarreo"), (dec(s + 1), "calculo")])
    return dict(v=dict(x=dec(x), y=dec(y)), a=x, b=y, answer=0, options=[0, 1, 2, 3], labels=labels, diagnosis=diag,
                explanation=f"{ta} décimos más {tb} décimos son {ta + tb} décimos: un entero" + (f" y {P(ta + tb - 10, 'décimo', 'décimos')}" if ta + tb > 10 else " exacto") + f". Con los enteros, {dec(x)} + {dec(y)} = {dec(s)}.")


@family("proporcion", "Proporcionalidad", [4], "Busca primero cuánto corresponde a uno y después multiplica.")
@texts(
    ("Si {n1} cuadernos cuestan {c1} pesos, ¿cuánto cuestan {n2} cuadernos iguales?", "tienda", None),
    ("Con {n1} tazas de harina se hacen {c1} tortillas. Con la misma receta, ¿cuántas tortillas se hacen con {n2} tazas?", "cocina", None),
    ("Una lancha recorre {c1} kilómetros en {n1} horas, siempre a la misma velocidad. ¿Cuántos kilómetros recorre en {n2} horas?", "mar", None),
    ("Por {n1} kilogramos de jitomate se pagan {c1} pesos. ¿Cuánto se paga por {n2} kilogramos al mismo precio?", "tienda", dict(transfer=True)),
)
def proporcion(rng, level, t):
    n1, n2 = rng.randint(2, 4), rng.randint(5, 9)
    u = rng.randint(3, 15)
    c1 = n1 * u
    ans = n2 * u
    opts, diag = numeric(ans, [(c1 + (n2 - n1), "aditivo"), (c1 * n2, "operacion"), (ans + u, "calculo"), (ans - u, "calculo")])
    return dict(v=dict(n1=n1, n2=n2, c1=c1), a=c1, b=n2, answer=ans, options=opts, diagnosis=diag,
                explanation=f"A uno le corresponde {c1} ÷ {n1} = {u}. Para {n2}: {n2} × {u} = {ans}.")


# ─────────────────────────────── Revisión ───────────────────────────────

BAD = [
    (re.compile(r"(^|[.?!]\s+)\d"), "empieza con cifra"),
    (re.compile(r"(?<![\d.])1 (?!hora\b|minuto\b|entero\b)[a-záéíóúñ]+s\b"), "concordancia con 1"),
    (re.compile(r"(?<![\d./:])0 (?!al\b)[a-záéíóúñ]"), "cero con sustantivo"),
    (re.compile(r"\d,\d"), "coma decimal"),
    (re.compile(r"\btizas?\b|\bbaldosas?\b"), "léxico"),
    (re.compile(r"\{|\}"), "plantilla sin llenar"),
    (re.compile(r"\bquedan\b.*\b(colocan|agregan|suben)\b"), "non sequitur"),
]


def lint(text, where, prompt=True):
    """Las explicaciones pueden empezar con una operación («25 ÷ 5 = 5»); los enunciados no."""
    for rx, why in BAD[0 if prompt else 1:]:
        assert not rx.search(text), (why, where, text)


def build():
    rng = random.Random(20261211)
    rows, prompts = [], set()
    templates = 0
    for f in FAMILIES:
        for ti, t in enumerate(f["texts"]):
            levels = t.get("levels", f["levels"])
            templates += 1
            for level in levels:
                made = 0
                for attempt in range(6000):
                    item = f["make"](rng, level, t)
                    if not item:
                        continue
                    prompt = t["text"].format(**item["v"]).replace("m..", "m.")
                    item["explanation"] = item["explanation"].replace("m..", "m.")
                    if prompt in prompts:
                        continue
                    lint(prompt, f["key"])
                    lint(item["explanation"], f["key"], prompt=False)
                    labels = item.get("labels")
                    for label in labels or []:
                        lint(label, f["key"], prompt=False)
                    opts = item["options"]
                    assert len(opts) == 4 and len(set(opts)) == 4 and item["answer"] in opts, (f["key"], prompt, opts)
                    assert all(isinstance(n, int) and 0 <= n <= 2500 for n in opts)
                    assert set(item["diagnosis"]) == {str(n) for n in opts if n != item["answer"]}, (f["key"], prompt, item["diagnosis"], opts)
                    assert all(code in DIAGNOSIS for code in item["diagnosis"].values())
                    if labels:
                        assert len(set(labels)) == 4 and item["answer"] == 0
                    prompts.add(prompt)
                    made += 1
                    q = dict(id=f"v05-{f['key']}-{ti + 1}-L{level}-{made:02}", template=f"v05-{f['key']}-{ti + 1}", family=f["key"], context=t["context"],
                             level=level, pool="transfer" if t.get("transfer") else "practice", dimension=f["dimension"], prompt=prompt,
                             hintText=f["hint"], explanation=item["explanation"], a=item["a"], b=item["b"], answer=item["answer"], options=opts,
                             solution=labels[0] if labels else str(item["answer"]), diagnosis=item["diagnosis"], contentVersion=VERSION)
                    if labels:
                        q["labels"] = labels
                    rows.append(q)
                    if made == PER_LEVEL:
                        break
                assert made >= 4, (f["key"], ti, level, made)
    # Cada nivel debe tener práctica y reserva, con suficientes plantillas para no repetir seguido.
    for level in (1, 2, 3, 4):
        for pool in ("practice", "transfer"):
            tpl = {q["template"] for q in rows if q["level"] == level and q["pool"] == pool}
            assert len(tpl) >= (9 if pool == "practice" else 2), (level, pool, len(tpl))
    practice = {q["template"] for q in rows if q["pool"] == "practice"}
    assert not any(q["template"] in practice for q in rows if q["pool"] == "transfer")
    # Datos compactos: lo común a una plantilla se guarda una vez.
    keys = ["template", "family", "context", "level", "pool", "dimension", "hintText"]
    meta, index = [], {}
    compact = []
    for q in rows:
        k = (q["template"], q["level"], q["pool"])
        if k not in index:
            index[k] = len(meta)
            meta.append({key: q[key] for key in keys})
        rest = {key: val for key, val in q.items() if key not in keys and key != "contentVersion"}
        compact.append([index[k], rest])
    body = ("// Generado por scripts/build-bank-05.py. Versión publicada inmutable: no editar a mano.\n"
            f"export const BANK_05_VERSION={json.dumps(VERSION)};\n"
            f"export const DIAGNOSIS_NAMES={json.dumps(DIAGNOSIS, ensure_ascii=False, separators=(',', ':'))};\n"
            f"const M={json.dumps(meta, ensure_ascii=False, separators=(',', ':'))};\n"
            f"const R={json.dumps(compact, ensure_ascii=False, separators=(',', ':'))};\n"
            "export const BANK_05=R.map(([m,q])=>Object.freeze({...M[m],...q,contentVersion:BANK_05_VERSION}));\n")
    out = ROOT / "web/bank-v05.js"
    out.write_text(body, encoding="utf-8")
    counts = collections.Counter(f"L{q['level']}-{q['pool']}" for q in rows)
    fams = collections.Counter(q["dimension"] for q in rows)
    manifest = dict(version=VERSION, authorship="Contenido editorial original asistido por IA, generado antes de distribuir. Sin IA en tiempo de ejecución.",
                    review="Revisión matemática y editorial interna automatizada (concordancia, punto decimal, léxico, distractores con diagnóstico). Pendiente: revisión independiente de al menos dos docentes de primaria.",
                    replaces="Banco 0.3.0 y extensión 0.4.0 en el juego libre; ambos se conservan para validar informes anteriores.",
                    families=len(FAMILIES), templates=templates, items=len(rows), counts=dict(sorted(counts.items())), dimensions=dict(sorted(fams.items())),
                    bytes=out.stat().st_size, sha256=hashlib.sha256(out.read_bytes()).hexdigest())
    (ROOT / "docs/BANK-MANIFEST-0.5.0.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    build()
