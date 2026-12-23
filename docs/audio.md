# Cómo funciona el audio

## La idea

La Web Audio API funciona como una cadena de pedales de guitarra. El sonido entra por un lado, pasa por cajas llamadas nodos y sale por los parlantes. Cada nodo hace una sola cosa.

```
                 ┌──────────────── original ────────────────────────────┐
video ─► entrada ┤                                                      ├─► parlantes
                 └► margen ─► graves ─┬─► directo ─────────┬─► limitador ┘
                                      └► retardo ► reverb ─┘
```

Hay dos caminos siempre conectados. Encender el efecto baja el volumen del camino original y sube el del procesado. Está en `src/audio/effect-engine.ts`.

## Los conceptos

**Muestras.** El audio digital es una lista de números, unos 48.000 por segundo, entre -1 y 1. Un efecto es una operación sobre esa lista.

**Velocidad y tono.** Un disco que gira más lento suena más grave. Eso es *slowed*: menos velocidad con el tono atado a ella. *Nightcore* es lo contrario. A 0,85x el tono baja casi 3 semitonos. Los navegadores corrigen el tono al cambiar la velocidad, así que lo apagamos con `preservesPitch = false`. Esto lo hace el `<video>`, no la cadena de nodos, y por eso está en `src/youtube/player-effect.ts`.

**Hz y decibelios.** Los Hz dicen qué tan grave o agudo es un sonido: un bajo está cerca de 50 a 200 Hz y el brillo de los platillos, por encima de 5.000. Los decibelios miden volumen: +6 dB duplica la señal.

**Graves (*bass boost*).** Un filtro *low shelf* sube todo lo que está por debajo de una frecuencia y deja igual el resto. Usamos +6 dB por debajo de unos 110 Hz.

**Reverb.** Es el eco de una habitación. Si das un aplauso en una iglesia y grabas lo que queda sonando, tienes su *respuesta al impulso*. Un nodo llamado *convolver* aplica esa grabación a cada muestra de la canción. Nosotros la fabricamos con ruido que se apaga poco a poco, en `src/core/impulse-response.ts`:

- *Cola*: cuánto tarda en apagarse. Ahora 2,8 segundos.
- *Pre-retardo*: la pausa antes del eco. Mantiene clara la voz. Ahora 25 ms.
- *Brillo*: cuántos agudos tiene el eco. Con menos, suena más cálido.
- *Mezcla*: cuánto eco se oye frente al sonido directo. Ahora 35 %.

**Limitador.** Si la suma de efectos pasa de 1, el sonido se recorta y se oye roto. El limitador baja el volumen en los picos. El *margen* del inicio baja un poco la señal para que el limitador trabaje menos.

**Rampas.** Un salto brusco en el volumen se oye como un chasquido. Por eso todo cambio se hace en unas centésimas de segundo.

## Las reglas de Chrome

- El audio solo puede activarse después de un clic o una tecla. El atajo cumple esa función.
- Un `<video>` se conecta a la cadena una sola vez y ya no vuelve a su salida normal. Apagar el efecto significa usar el camino original de la cadena.

## Para experimentar

Cambia un valor a la vez en `src/core/effect-settings.ts`, compila, recarga la extensión y la página, y compara:

| Prueba | Qué vas a notar |
|---|---|
| `playbackRate` en 0.75 y luego en 1.25 | De muy lento a nightcore |
| `keepPitch: true` | Más lento, pero con la voz en su tono |
| `mix` en 0.1 y luego en 0.7 | De una sala pequeña a sonar lejos |
| `tailSeconds` en 0.8 y luego en 6 | De un cuarto a una catedral |
| `gainDb` en 0 y luego en 12 | Sin refuerzo de graves, y con demasiado |
