# Plan

Cada fase termina en una decisión de Sebastián. La siguiente no empieza sin ella.

| Fase | Resultado | Estado |
|---|---|---|
| 1. Versión preliminar | Saber si suena bien y es viable | Aprobada el 2026-12-23 |
| 2. Motor completo | Todos los efectos y presets, ajustables en vivo | Siguiente |
| 3. Popup funcional | Usarla sin tocar código, con un diseño sencillo | Pendiente |
| 4. Diseño y publicación | Que se vea bien y, si se decide, publicarla | Pendiente |

La versión web se planifica después de la fase 4.

## Fase 1: versión preliminar

**T-01. Base y prueba de concepto.** Un solo efecto con valores fijos (`src/core/effect-settings.ts`), que se enciende y apaga con `Alt+A`.

### Prueba de escucha

Con cinco canciones que conozcas bien, de estilos distintos, y con audífonos:

- [ ] El efecto suena mejor que el original en varias de ellas.
- [ ] La imagen y el sonido van juntos. Se nota mejor en un video donde alguien canta a cámara.
- [ ] Sigue funcionando al pasar a otro video desde recomendados, una lista y el buscador.
- [ ] No hay chasquidos al encender y apagar, ni distorsión en las partes fuertes.
- [ ] Un anuncio en medio no deja el efecto roto.

**Decisión (2026-12-23):** seguir. Sebastián la probó en YouTube y suena tan bien como la extensión que ya usaba. La lista de arriba sirve también para repetir la prueba después de cada cambio en el motor.

## Fase 2: motor completo

- **T-02. Parámetros.** Rangos, unidades, valores por defecto y los seis presets en `core`, con validación.
- **T-03. Efectos ajustables.** Filtro de agudos, volumen de salida y cambios en vivo sin chasquidos. Cambiar la duración o el brillo de la reverb obliga a generar una cola nueva, así que necesita un cruce entre la vieja y la nueva.
- **T-04. Casos de YouTube.** Lo que falle en la prueba de escucha, más anuncios, miniplayer y transmisiones en vivo.

**Decisión:** los seis presets suenan claramente distintos y bien.

## Fase 3: popup funcional

- **T-05. Mensajes y guardado.** Comunicación entre popup y página, y último ajuste en `chrome.storage`. Agrega el permiso `storage`.
- **T-06. Popup.** Todos los controles en React, con un estilo mínimo, y avisos cuando no hay video o falta activar el audio.
- **T-07. Presets propios.** Guardar, aplicar, renombrar y borrar.

**Decisión:** recorrer la sección 9 de `IMPLEMENTATION.md` y usarla unos días.

## Fase 4: diseño y publicación

- **T-08. Diseño del popup.** Se define con Sebastián antes de escribir código.
- **T-09. Publicación.** Solo si se decide: ícono, textos, política de privacidad y ficha de la tienda.

## Después: versión web

Procesa archivos propios y permite descargar el resultado. Reutiliza `core`, `audio` y `ui`: el mismo motor que hoy suena en vivo se ejecuta sobre un `OfflineAudioContext`, que calcula el audio sin reproducirlo. Los tests del motor ya lo usan así. La velocidad es la excepción: en YouTube la cambia el `<video>`, y en la web habrá que resolverla aparte.

No incluye descargar audio de YouTube, que sigue fuera de alcance.
