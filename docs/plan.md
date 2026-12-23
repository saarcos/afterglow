# Plan

Cada ticket se trabaja en su propio thread, rama y pull request, como indica la sección 5 de `standards.md`.

| Ticket | Resultado | Depende de | Estado |
|---|---|---|---|
| **Fase 1: versión preliminar** | | | **Aprobada el 2026-12-23** |
| T-01 | Un efecto fijo que se enciende con `Alt+A` | | Hecho |
| **Fase 2: motor completo** | | | |
| T-02 | Parámetros, rangos y los seis presets | T-01 | Siguiente |
| T-03 | Todos los efectos, ajustables en vivo | T-02 | Pendiente |
| T-04 | Comportamiento correcto con anuncios, miniplayer y en vivo | T-03 | Pendiente |
| **Fase 3: popup funcional** | | | |
| T-05 | Ajustes guardados y comunicación con la página | T-03 | Pendiente |
| T-06 | Popup con todos los controles | T-05 | Pendiente |
| T-07 | Presets propios | T-06 | Pendiente |
| **Fase 4: diseño y publicación** | | | |
| T-08 | Diseño cuidado del popup | Decisión de la fase 3 | Pendiente |
| T-09 | Publicación en la Chrome Web Store | T-08 y decisión de publicar | Pendiente |

```
T-01 ─► T-02 ─► T-03 ─┬─► T-04 ──────────────────┐
                      └─► T-05 ─► T-06 ─► T-07 ──┴─► decisión ─► T-08 ─► T-09
```

T-04 y T-05 pueden ir en paralelo. Los demás van en orden.

## Fase 1: versión preliminar

**T-01. Base y prueba de concepto.** Un solo efecto con valores fijos en `src/core/effect-settings.ts`.

### Prueba de escucha

Se repite después de cada ticket que cambie el sonido, con canciones conocidas y audífonos:

- [ ] El efecto suena mejor que el original en varias de ellas.
- [ ] La imagen y el sonido van juntos. Se nota mejor en un video donde alguien canta a cámara.
- [ ] Sigue funcionando al pasar a otro video desde recomendados, una lista y el buscador.
- [ ] No hay chasquidos al encender y apagar, ni distorsión en las partes fuertes.
- [ ] Un anuncio en medio no deja el efecto roto.

**Decisión (2026-12-23):** seguir. Sebastián la probó en YouTube y suena tan bien como la extensión que ya usaba.

## Fase 2: motor completo

### T-02. Parámetros y presets

- **Se consigue:** una única definición de qué se puede ajustar, entre qué límites y con qué valores.
- **Incluye:** todos los parámetros de la sección 2 de `IMPLEMENTATION.md`, con unidad, rango y valor por defecto; los seis presets incluidos; una función que valida y completa un ajuste incompleto o viejo.
- **No incluye:** cambios en el sonido ni en la interfaz.
- **A tener en cuenta:** el motor, el popup y los datos guardados dependen de esta forma. Cambiarla después cuesta más.
- **Posible decisión:** qué carácter debe tener cada preset. Los valores se afinan de oído en T-06.
- **Terminado cuando:** todos los presets están dentro de rango y un ajuste guardado con campos faltantes, sobrantes o inválidos se convierte en uno utilizable.

### T-03. Efectos ajustables en vivo

- **Se consigue:** un motor que recibe un ajuste nuevo mientras suena la música.
- **Incluye:** filtro de agudos, volumen de salida y actualización de todos los parámetros.
- **A tener en cuenta:** la duración y el brillo de la reverb no se pueden mover como un volumen. Hay que fabricar otra cola y cruzarla con la anterior, sin hacerlo en cada paso del deslizador.
- **Terminado cuando:** los tests miden que ningún parámetro produce chasquidos al cambiar, y que los extremos combinados no distorsionan.

### T-04. Casos de YouTube

- **Se consigue:** que el efecto se comporte bien fuera del caso simple.
- **Incluye:** anuncios, miniplayer, listas, transmisiones en vivo y cambios de velocidad hechos desde el menú de YouTube.
- **A tener en cuenta:** es probable que anuncios y video compartan el mismo elemento, y que hoy un anuncio también suene lento. Se comprueba primero en YouTube real.
- **Posibles decisiones:** si los anuncios llevan efecto, y quién gana cuando el usuario cambia la velocidad desde YouTube.
- **Terminado cuando:** cada caso tiene un comportamiento definido, un test sobre la página de prueba y una comprobación a mano en YouTube.

La fase 3 no espera una decisión: los presets se juzgan mejor con el popup en la mano.

## Fase 3: popup funcional

### T-05. Guardado y comunicación

- **Se consigue:** que el ajuste sobreviva a cerrar Chrome y que el popup pueda hablar con la página.
- **Incluye:** la capa `platform`, el último ajuste en `chrome.storage` y el estado de la página: sin video, falta activar el audio, encendido o apagado.
- **Permiso nuevo:** `storage`.
- **A tener en cuenta:** puede haber varias pestañas de YouTube abiertas, y un clic en el popup no cuenta como interacción con la página para activar el audio.
- **Posibles decisiones:** si el efecto se enciende solo al abrir otro video o al volver a Chrome, y si el ajuste es común a todas las pestañas.
- **Terminado cuando:** el ajuste se recupera al recargar y al reiniciar Chrome, y los datos dañados no rompen nada.

### T-06. Popup con controles

- **Se consigue:** usar todo sin tocar código.
- **Incluye:** encender y apagar, los seis presets, un control por parámetro con su unidad y avisos de estado. Estilo mínimo, sin diseño final.
- **Dependencias nuevas:** `react`, `react-dom`, sus tipos y `eslint-plugin-react-hooks`.
- **A tener en cuenta:** los componentes solo reciben datos y callbacks, para reutilizarlos en la web.
- **Posible decisión:** los valores finales de los presets, escuchándolos.
- **Terminado cuando:** cada control se oye al moverlo y los seis presets suenan claramente distintos.

### T-07. Presets propios

- **Se consigue:** guardar tus combinaciones.
- **Incluye:** guardar con nombre, aplicar, renombrar y borrar. Los incluidos no se modifican.
- **Posibles decisiones:** qué pasa con un nombre repetido y si borrar pide confirmación.
- **Terminado cuando:** los presets sobreviven a reiniciar Chrome.

**Decisión de la fase:** recorrer la sección 9 de `IMPLEMENTATION.md` y usarla unos días. Después: pulir, pasar al diseño o parar.

## Fase 4: diseño y publicación

### T-08. Diseño del popup

- **Se consigue:** que no parezca una extensión improvisada.
- **Decisión previa:** Sebastián elige una dirección visual entre propuestas antes de escribir código.

### T-09. Publicación

- **Solo si se decide publicar.**
- **Incluye:** ícono, textos, capturas, política de privacidad y ficha de la tienda. Enviarla a revisión lo aprueba Sebastián.

## Después: versión web

Procesa archivos propios y permite descargar el resultado. Reutiliza `core`, `audio` y `ui`: el mismo motor que hoy suena en vivo se ejecuta sobre un `OfflineAudioContext`, que calcula el audio sin reproducirlo. Los tests del motor ya lo usan así. La velocidad es la excepción: en YouTube la cambia el `<video>`, y en la web habrá que resolverla aparte.

Se divide en tickets cuando termine la fase 4. No incluye descargar audio de YouTube, que sigue fuera de alcance.
