# Afterglow

Extensión de Chrome que aplica efectos de audio en vivo a YouTube. Está en fase de prueba: por ahora tiene un solo efecto, *slowed + reverb* con refuerzo de graves.

## Probarla

1. Ejecuta `npm install` y `npm run build`, que genera la carpeta `dist`.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta `dist`.
4. Abre o recarga un video de YouTube y pulsa `Alt+A` para encender y apagar el efecto.

Después de recompilar, recarga la extensión en `chrome://extensions` y también la página de YouTube.

## Más

- [Plan](docs/plan.md)
- [Cómo funciona el audio](docs/audio.md)
- [Estándares](docs/standards.md)
- [Requisitos](IMPLEMENTATION.md)
