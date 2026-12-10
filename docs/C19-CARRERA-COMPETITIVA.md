# C19 · Carrera competitiva: todos reman, los rivales siguen al niño

## Por qué

En la 0.21–0.22 la prisa venía de una compuerta de respuestas que se acercaba (lógica de «space invaders») y los rivales, con un ritmo fijo y lento, quedaban detenidos al fondo. Se perdía lo central: llegar primero a la meta contra rivales que se mueven.

## Lo que hace el juego de referencia (análisis del código público del juego)

Se revisó el JavaScript que el sitio de referencia sirve para su carrera de nutrias (motor de carreras compartido). Mecánica observada, descrita aquí con nuestras palabras:

- Todos los corredores avanzan siempre: el grupo tiene una velocidad base que crece con los aciertos totales; la posición relativa de cada uno depende de su puntaje frente al de los demás, con una separación que se abre en los primeros segundos.
- Acierto: impulso hacia adelante. Error: retroceso y pérdida de puntos; se premia la precisión sobre adivinar.
- Rivales simulados: cada uno recibe un ritmo base distinto (repartidos entre un mínimo y un máximo propios del juego) y una precisión entre 75 % y 95 %. Cada intento llega a un intervalo igual a 60 dividido entre el promedio de su ritmo base y el ritmo vivo del jugador (aciertos por minuto hasta ese momento), con medio segundo de variación.
- Efecto: la carrera se mantiene cerrada. El niño compite contra su propio ritmo: si mejora, los rivales lo siguen sólo a medias y gana; si se frena, lo rebasan.

## Valoración pedagógica

- **Desafío ajustado (zona de desarrollo próximo, flujo):** la referencia es el propio niño, no un estándar externo; evita la frustración del niño pausado y el aburrimiento del rápido.
- **Autocomparación:** ganar depende de superar el propio ritmo; el lugar informa progreso personal, no jerarquía entre compañeros.
- **Precisión antes que velocidad:** el retroceso por error desalienta tocar al azar.
- **Límite:** el «elástico» puede ocultar mejoras absolutas; por eso la pantalla final y el panel docente muestran ritmo y precisión reales, no sólo el lugar.

## Adaptación en Sendero (implementación propia)

- Ritmos de los rivales: 1,4 ×, 1,1 × y 0,85 × el ritmo calibrado del niño (mediana de sus respuestas sin ayuda; sin historial, 20 s por respuesta, la línea base más pausada). Precisión 95 %, 85 % y 75 %, en orden aleatorio.
- Intervalo de cada intento: 60 / promedio(ritmo base, ritmo vivo); el ritmo vivo cuenta desde los 8 s y nunca menos de la mitad del base, para que un niño detenido no congele la carrera.
- Error del niño: retrocede un tramo. Error de un rival: no avanza.
- Calibración por simulación (200 carreras por caso): al propio ritmo, 1.º 20 %, 2.º 54 %, 3.º 25 %; mejorando 30 %, 1.º 82 %; frenándose 30 %, 1.º 0 %, 3.º–4.º 80 %. Igual a 80 aciertos por minuto.
- Las respuestas esperan junto a Luma; ya no hay compuerta que pase de largo. Una pista superior muestra a los cuatro corredores rumbo a la bandera. El río corre más cuando el grupo acierta y cada acierto de un rival se ve como un impulso de su canoa.
- «Carrera a la meta» (12 aciertos) es el modo principal; «Río rápido» de 60 s sigue disponible. Registro `sendero.round.v1` con protocolo 2; las rondas del protocolo 1 siguen siendo válidas.
