# Estándares

Cada regla evita un problema concreto. Si un cambio necesita romper una, el agente se detiene y lo consulta con Sebastián.

## 1. Capas y carpetas

```
src/
├── core/          datos y cálculo puro: parámetros, rangos, presets, respuesta de la reverb
├── audio/         motor de efectos. Solo usa Web Audio API
├── youtube/       lo que toca la página: el video, el atajo, los avisos
├── platform/      único lugar con chrome.* (desde la fase 2)
├── ui/            componentes de React (desde la fase 3)
└── entrypoints/   arranque: crea las piezas y las conecta
tests/
├── unit/          core y funciones puras
└── e2e/           motor y extensión en Chromium real
```

| Capa | Puede importar |
|---|---|
| `core` | Nada de otras capas |
| `audio` | `core` |
| `youtube` | `core`, `audio` |
| `platform` | `core` |
| `ui` | `core` |
| `entrypoints` | Todas. Solo conecta piezas |

ESLint comprueba esta tabla. `core`, `audio` y `ui` son lo que reutilizará la versión web, por eso no conocen ni YouTube ni Chrome.

Una carpeta se crea cuando un ticket la necesita, no antes.

## 2. Reglas de arquitectura

| # | Regla | Antipatrón que evita |
|---|---|---|
| A1 | `audio` recibe un `BaseAudioContext`. No crea contextos ni busca elementos en la página | Un motor que no sirve para exportar archivos en la web |
| A2 | Los valores por defecto, rangos, unidades y presets se definen una sola vez, en `core` | El motor y el popup con números distintos |
| A3 | Un valor que se oye se cambia con una rampa (`setTargetAtTime` o similar), nunca asignando `.value` en vivo | Chasquidos al mover un control |
| A4 | Un `<video>` se conecta al audio en un único lugar, que recuerda cuáles ya conectó | El error de Chrome al conectar dos veces |
| A5 | No se conecta un `<video>` hasta que el `AudioContext` esté activo | Un video que se queda mudo |
| A6 | Un video conectado no se desconecta. Apagar el efecto es pasar al camino original | Silencio, porque Chrome no devuelve el audio a su salida normal |
| A7 | Los cambios de video se detectan con eventos (`playing`, `ratechange`). Sin `setInterval` ni esperas fijas | Sondeos que gastan batería y fallan según la velocidad del equipo |
| A8 | Toda la salida procesada pasa por el limitador | Distorsión al sumar efectos |
| A9 | Los mensajes entre popup y página son una unión discriminada en un solo archivo y se validan al recibirlos | Mensajes de texto libre y `any` |
| A10 | Lo que se lee de `chrome.storage` se valida y se completa con los valores por defecto | Un ajuste viejo que rompe la extensión |
| A11 | Todo error se maneja con un efecto visible o se propaga. No hay `catch` vacíos | Fallas que nadie ve |
| A12 | Sin red ni datos recolectados. Permisos: solo los que use el ticket actual | Una revisión difícil en la Chrome Web Store |

Además:

- Una abstracción aparece con su segundo uso real, no por si acaso.
- Los nombres dicen unidad cuando la hay: `gainDb`, `tailSeconds`, `frequencyHz`.
- El código y los nombres van en inglés. La documentación va en español.

## 3. Comentarios

El código no lleva comentarios. Se permite uno solo cuando el motivo no cabe en un nombre, un tipo o un test:

- La URL de un documento externo que explica una llamada.
- El enlace a un bug de Chrome o de una dependencia que obliga a una solución rara.

Un comentario no justifica dejar algo sin arreglar. Si el código está mal, se arregla o se informa a Sebastián. ESLint rechaza `TODO`, `FIXME`, `HACK`, `@ts-ignore` y `eslint-disable`.

La explicación de los conceptos va en `docs/audio.md`, no en el código.

## 4. Tests

- `core` se prueba con tests unitarios escritos junto con el código.
- El motor se prueba midiendo el sonido que produce con `OfflineAudioContext`: volumen máximo, graves, cola de reverb y ausencia de saltos. No se prueban los nodos internos.
- La extensión se prueba sobre una página propia que imita al reproductor. No se depende de YouTube en los tests.
- Un bug se reproduce con un test antes de corregirlo.
- Un test que falla no se borra, no se salta y no se le suben los márgenes para que pase.
- Que algo suene bien solo lo decide Sebastián, escuchándolo en YouTube.

## 5. Forma de trabajo

### Al empezar un ticket

Cada ticket arranca en un thread nuevo. Antes de escribir código, el agente lee el ticket y el código que toca, y le explica a Sebastián, sin jerga:

1. **Qué se consigue** y cómo se nota al usar la extensión.
2. **Cómo encaja en la arquitectura:** qué piezas cambian, cuáles son nuevas y cómo pasa la información entre ellas. Con un diagrama si hay más de dos piezas.
3. **Los matices:** qué puede salir mal, qué límites pone Chrome o YouTube y qué alternativas se descartaron.
4. **Las decisiones que necesita de él**, con alternativas, pros, contras y una recomendación.

Si hay una decisión que cambia el resultado, espera la respuesta antes de construir esa parte. Si no hay ninguna, lo dice y continúa. Las decisiones sencillas las toma el agente y las menciona.

### Durante el ticket

1. Trabaja solo ese ticket. No adelantes trabajo de otros.
2. Si el código existente incumple una regla, no lo copies. Corrígelo si está en tu ticket y, si no, infórmalo.
3. Si una API no se comporta como dice el plan, dilo y propón un cambio. No lo rodees en silencio.

### Ramas

Nadie hace push directo a `main`. Cada rama sale de `main` actualizado y resuelve una sola cosa.

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feature/` | Un ticket del plan | `feature/t-02-settings-and-presets` |
| `fix/` | Un error. Lleva el número del issue si existe | `fix/12-silent-after-ad` |
| `docs/` | Solo documentación | `docs/audio-guide` |
| `chore/` | Herramientas, CI o dependencias | `chore/update-playwright` |

Nombres en inglés, en minúsculas y con guiones.

### Pull requests

1. Título en inglés y en imperativo, con el ticket al inicio si lo hay: `T-02: Define settings and presets`.
2. Descripción en español, con la plantilla del repositorio.
3. CI en verde antes de pedir la revisión. Un fallo se arregla en el código, nunca saltando el test o la regla.
4. Sebastián revisa y decide el merge. Se usa *squash*, para que cada ticket quede como un solo commit en `main`.
5. El mismo pull request actualiza el estado del ticket en `docs/plan.md`.

### Al cerrar un ticket

El agente entrega:

- qué cambió y cómo probarlo a mano;
- qué quedó sin comprobar;
- el concepto nuevo, en pocas frases y sin jerga, con los archivos donde verlo. Si es de audio, se agrega a `docs/audio.md`.
