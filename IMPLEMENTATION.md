# Afterglow — Requerimientos de implementación (fase 1 / MVP)

Afterglow es una extensión personal de Chrome que procesa en tiempo real el audio de los videos de YouTube
para darle efectos tipo slowed, nightcore, reverb y bass boost. Este documento define qué debe hacer y con qué
tecnologías; el diseño detallado y el plan de implementación quedan a cargo de quien implemente.

---

## 1. Objetivo

Que una canción que ya cansa vuelva a sonar distinta, aplicando efectos en vivo sobre YouTube, sin pagar
por funciones básicas y sin descargar nada.

El proyecto tiene dos etapas:

1. **Extensión de Chrome** (este documento): efectos en vivo sobre YouTube.
2. **Website** (después): procesa archivos de audio propios y exporta el resultado, reutilizando el mismo motor de audio.

---

## 2. Requerimientos funcionales

### Efectos

- **Velocidad** ajustable (aprox. 0.5x a 1.5x), con opción de mantener el tono o dejar que cambie con la velocidad
  (tono ligado = efecto slowed al bajar, nightcore al subir).
- **Reverb** ajustable: cantidad de mezcla, duración de la cola, pre-retardo y brillo.
- **Bass boost** ajustable: ganancia y frecuencia de corte.
- **Filtro de agudos** (low-pass) ajustable, para efectos tipo lo-fi.
- **Volumen de salida** ajustable.
- **Limitador** siempre activo para evitar distorsión cuando los efectos suman volumen.

### Control

- **Popup** con todos los controles, que cambian el sonido en vivo.
- **Encender/apagar** el efecto para comparar con el original, desde el popup y con un atajo de teclado.
- **Presets incluidos:** Original, Slowed + reverb, Nightcore, Daycore, Bass boosted, Lo-fi.
- **Presets propios:** guardar el ajuste actual con nombre, aplicar, renombrar y borrar. Los incluidos no se pueden modificar.
- **Persistencia:** el último ajuste y los presets se mantienen al cerrar el popup, recargar la página o reiniciar Chrome.

---

## 3. Requerimientos no funcionales

- **Sin cortes ni chasquidos** al mover controles o encender/apagar el efecto.
- **Sin desincronización** entre audio e imagen.
- **Robusto ante la navegación de YouTube:** debe seguir funcionando al pasar de un video a otro sin recargar la página.
- **Sin silencios inesperados:** antes de que el audio procesado se active, el video debe sonar normal.
- **Privacidad y permisos mínimos:** solo acceso a YouTube y almacenamiento local; sin red, sin recolectar datos.
- **UI cuidada:** tema oscuro, deslizadores con estilo propio, valores visibles con su unidad, espaciado consistente.
  No debe verse como una extensión improvisada.
- **Mantenible:** TypeScript estricto, lógica pura cubierta con tests unitarios.

---

## 4. Tecnologías

| Área | Tecnología |
| --- | --- |
| Plataforma | Chrome Extension, Manifest V3 |
| Lenguaje | TypeScript (strict) |
| Audio | Web Audio API |
| UI | React + CSS propio (sin librerías de componentes) |
| Build | esbuild |
| Almacenamiento | `chrome.storage` |
| Tests unitarios | Vitest |
| Tests E2E (opcional) | Playwright, cargando la extensión en Chromium |

---

## 5. Principios de arquitectura

- **Motor de audio independiente:** el procesamiento de audio vive en un módulo que no depende de las APIs de Chrome
  ni del DOM. Debe poder usarse tal cual en el website, incluido el renderizado sin reproducción para exportar.
- **Componentes de UI reutilizables:** los controles de la interfaz se construyen como componentes de React que
  solo reciben datos y callbacks; la comunicación con la extensión vive fuera de ellos. El website los reutiliza.
- **Una sola fuente de verdad** para los parámetros (valores por defecto, rangos y presets), compartida por el motor y la UI.
- **Datos guardados tolerantes a cambios:** si en el futuro se agregan parámetros, los ajustes guardados antes no deben romper nada.

---

## 6. Restricciones técnicas conocidas

Puntos que el plan de implementación debe resolver explícitamente:

- Un elemento de video solo puede conectarse una vez a la Web Audio API.
- YouTube es una aplicación de una sola página: el elemento de video puede reemplazarse al navegar.
- Chrome no permite activar el audio procesado sin una interacción previa del usuario.
- YouTube puede restablecer la velocidad de reproducción al cargar un video.
- El atajo de teclado no debe dispararse mientras se escribe en campos de texto de la página.

---

## 7. Fuera de alcance

- Descargar, grabar o exportar audio de YouTube.
- Cambio de tono independiente de la velocidad, bucle de una sección, memoria por canción, ecualizador de varias bandas,
  efecto 8D, filtros de voz (fases posteriores).
- Sitios distintos de YouTube.
- Publicación en la Chrome Web Store.

---

## 8. Validación previa

Antes de construir el proyecto completo, hacer una prueba de concepto mínima con valores fijos
(velocidad reducida con tono ligado, reverb y bass boost) y un atajo para comparar con el original.
Continuar solo si:

- [ ] El efecto suena mejor que el original en varias canciones conocidas.
- [ ] No hay desincronización.
- [ ] Sobrevive al cambio de video.
- [ ] No hay chasquidos ni distorsión audibles.

---

## 9. Criterios de aceptación del MVP

- [ ] Todos los efectos de la sección 2 funcionan en vivo desde el popup.
- [ ] Los presets incluidos suenan claramente distintos entre sí.
- [ ] Los presets propios y el último ajuste sobreviven a reiniciar Chrome.
- [ ] Encender/apagar el efecto es inmediato y sin chasquidos, desde el popup y con el atajo.
- [ ] Funciona al navegar entre videos desde recomendados, listas y el buscador.
- [ ] El popup indica claramente cuando no está en una página de YouTube o falta activar el audio.
- [ ] Ajustes extremos (graves y reverb al máximo) no distorsionan.
- [ ] Typecheck y tests unitarios en verde; sin errores de la extensión en consola.
