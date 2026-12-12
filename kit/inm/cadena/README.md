# Cadena fija del Editor INM (fotos → video 9:16, sin créditos)

Todo corre gratis en CPU. Los modelos (Depth Anything V2 Small, SAM, Real-ESRGAN, RIFE) se bajan al vuelo de
Hugging Face la primera vez; **nunca se suben al repo**, ni videos ni fotos.

```bash
bash kit/inm/cadena/setup.sh
export HF_HUB_DISABLE_XET=1
```

## El orden de la cadena

| Paso | Script | Qué hace | Tiempo |
|---|---|---|---|
| 1 | `corregir.py foto.jpg corregida.jpg` | Endereza verticales (paredes, ventanales) y aclara sombras, con OpenCV. Sin IA que invente. Deja también `corregida-comparacion.jpg` (original vs corregida). | segundos |
| 2 | `esrgan.py corregida.jpg nitida.png [--escala 2]` | Real-ESRGAN x4: agranda sin inventar. Con `--escala 2` (por defecto) corre x4 y reduce a 2x: más nítido que agrandar directo. Recomendado cuando la foto es horizontal (en 9:16 se agranda ~2x). | ~10–15 min por foto |
| 3 | `animar.py …` | Animación 3D propia en 9:16 (ver abajo). | ~1 min por toma de 5 s |
| 3b | `revelacion_v2.py vacia.jpg amoblada.png salida.mp4` | Revelación con cámara 3D. | ~4 min |
| (opcional) | `rife.py clip.mp4 clip60.mp4` | RIFE: duplica los cuadros para que el movimiento sea más suave. **Solo para clips de Wan**; las animaciones propias ya salen suaves. | ~4 min por 5 s |

## Animaciones 3D (`animar.py`)

La foto pasa por un mapa de profundidad y la cámara se mueve de verdad: lo cercano se mueve más que el fondo.
Sale en 1080×1920, 30 fps, sin audio; el Editor la mete como una toma más.

```bash
# una toma (5 s; fly-through 3 s)
python3 kit/inm/cadena/animar.py toma --foto f.jpg --mov push-in --salida s.mp4 [--foco-x 0.5] [--foco-y 0.5] [--zoom 1.0] [--exterior]
# walkthrough: encadena fotos entrando con zoom
python3 kit/inm/cadena/animar.py walkthrough --fotos letrero.jpg torre.jpg lobby.jpg --movs push-in crane-up push-in --focos-x 0.53 0.65 0.47 --salida w.mp4
# foto a foto: SOLO fotos del mismo ángulo (p. ej. dos del ventanal)
python3 kit/inm/cadena/animar.py foto-a-foto --fotos a.jpg b.jpg --salida f.mp4
```

Movimientos: `push-in`, `pull-back`, `pan`, `crane-up`, `boom-down`, `handheld`, `fly-through`.
`--foco-x/--foco-y` (0 a 1) dicen dónde mira la cámara: en una foto horizontal el 9:16 solo muestra un tercio del ancho.
`--exterior` quita el desenfoque de fondo (fachadas, torres).

**Orbit y Tilt Up no están aquí**: se hacen con Wan en fal (gasta créditos de fal), solo para inmuebles destacados y con OK de Fabricio. Pixly ya no se usa (Fabricio, 11 dic 2026).

## Revelación v2 (`revelacion_v2.py`)

Dos fotos del mismo encuadre: la vacía real y la amoblada con IA. La cámara recorre el cuarto y cada mueble entra
completo (con patas, reflejos y sombras) cuando entra a cuadro.

- Lleva **siempre** la etiqueta «Amoblado con IA, de referencia».
- El cielo y la vista por el ventanal son **siempre los reales** de la foto vacía.
- La foto amoblada debe respetar el espacio real; si inventa cosas, no se usa.

## Reglas

- No se borran personas, carros ni placas de las fotos.
- Nada de Soy Petra en este kit (muralla).
- Revisa cada video cuadro a cuadro antes de entregarlo.
