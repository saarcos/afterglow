# Afterglow

Extensión de Chrome que aplica efectos de audio en vivo a YouTube.

- `IMPLEMENTATION.md`: qué debe hacer el producto.
- `docs/plan.md`: tickets y en qué fase estamos.
- `docs/standards.md`: arquitectura, reglas y antipatrones. Es obligatorio.
- `docs/audio.md`: cómo funciona el audio, explicado para alguien que no viene de ese mundo.

## Antes de escribir código

1. Lee `docs/standards.md` completo y el ticket que toca en `docs/plan.md`.
2. Trabaja solo ese ticket. No empieces una fase si la decisión que la abre sigue pendiente.
3. Explícale a Sebastián qué se consigue, la arquitectura, los matices y las decisiones que necesitas de él, como indica la sección 5 de los estándares.
4. Crea una rama desde `main`: `feature/`, `fix/`, `docs/` o `chore/`. Nunca hagas push directo a `main`.

## Comandos

| Comando | Uso |
|---|---|
| `npm install` | Instala dependencias |
| `npm run dev` | Compila en `dist/` y recompila con cada cambio |
| `npm run build` | Compila en `dist/` una vez |
| `npm run check` | Lint, tipos y tests unitarios. Debe pasar antes de cerrar un ticket |
| `npm run test:e2e` | Prueba el motor y la extensión en Chromium. La primera vez, ejecuta `npx playwright install chromium` |

## Reglas que más se olvidan

- El código no lleva comentarios, salvo los casos de la sección 3 de los estándares.
- Un error de lint se arregla en el código. No se relaja la regla ni se desactiva.
- Entre capas se importa con `@/`, por ejemplo `@/core/effect-settings`.
- No se agregan dependencias ni permisos sin preguntar a Sebastián. Las aprobadas se instalan con `npm install --save-exact`.
- Sebastián quiere entender lo que se construye. Cierra cada ticket con la explicación que pide la sección 5 de los estándares.
