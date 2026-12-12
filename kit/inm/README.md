# Kit de edición INM · Petra Plataforma Inmobiliaria

Plantilla aparte de la de Soy Petra: no usa `kit/editar.py` ni `kit/postcard.py`, ni la paleta rosada.
La cuida el **Estilista INM**; la usa el **Editor INM** (no la cambia).

## Editar un video

```bash
bash petra-videos/kit/setup.sh            # ffmpeg + Pillow
python3 petra-videos/kit/inm/editar_inm.py trabajo.json
```

`ejemplo_trabajo_inm.json` es la muestra de la plantilla base (5 dic 2026): Estancia 70 Club Residencial,
apartamento en arriendo P36519, tomas de Petra Agentes (`listar_media_conjunto 1060`), voz Sofía.
Una corrida tarda ~2 min para 21 s.

## Qué pone la plantilla

| Pieza | Cómo se ve | Clave del trabajo |
|---|---|---|
| Logo | PETRA + «PLATAFORMA INMOBILIARIA» arriba al centro, todo el video menos el cierre | (siempre) |
| Gancho | Texto grande blanco al centro desde el cuadro 0; palabras clave en caja **menta** con letra oscura | `gancho` |
| Ficha | Tarjeta arriba, verde casi negro, esquinas redondeadas, raya menta; rótulo menta / título blanco (o **coral** si es cifra) / detalle. Cambia por espacio | `fichas` |
| Subtítulos | Frases de máx. 3 palabras abajo, blancas, palabra activa en menta | `palabras` |
| Cierre | Fondo verde casi negro, logo, «¿Te interesa?», botón **coral** con WhatsApp **300 121 5868**. SIEMPRE en los últimos 3,5 s | `cierre` |
| Audio | Voz + música con licencia que baja sola con la voz, -14 LUFS | `voz`, `musica` |

Colores: verde oscuro `#0B1D18`, menta `#7EE2B8`, coral `#FF754C`, blanco. Letra: Nunito Black/ExtraBold
(redondeada, licencia OFL en `fonts/`). Logo: `marca/logo-petra.png` (sacado de inm/marca del proyecto).

## Evidencia de la plantilla base

- Recetario INM: la ficha fija arriba (tipo + canon + «administración incluida», luego un dato por espacio)
  aparece en 3 recetas; lo más vistoso primero; cierre con el número en pantalla los últimos 3–4 s
  (todas las recetas lo piden porque los originales no lo ponen y la gente lo reclama en comentarios).
- Virales INM: texto fijo desde el cuadro 0 en los más vistos; recorrido de celular sin efectos.
- ver_video (casa 170 millones): el audio arranca en el segundo 0, sin silencio.

## Reglas

- Datos en pantalla SIEMPRE de Petra Agentes (`ficha_inmueble`, `ficha_conjunto`). Nunca el teléfono del propietario.
- Muralla: nada de Soy Petra, Del Mar ni su número. El único WhatsApp es 300 121 5868.
- Nada de música con derechos ni marcas ajenas.
- Revisa que la toma no tenga franjas negras (algunos videos de celular las traen al girar).
- `variante`: vacía = plantilla **oficial «precio_3s»** (Fabricio, 10 dic 2026 7:09 p. m.): logo solo en el cierre, gancho con caja menta, la **primera ficha** (que debe tener `t0: 0`: operación + precio + barrio; en un video de conjunto sin precio, nombre del conjunto + barrio) se ve solo hasta el seg. 3 (`precio_hasta`), y después el cuerpo lleva solo subtítulos de 80 px. `"base"` = la plantilla vieja del 5 dic (logo arriba + fichas oscuras que cambian por toma). Otras claves (`viral_tipico`, `limpia`, …) son pruebas A/B del Estilista INM.
- Los subtítulos nunca pasan al cierre (se cortan en `subs_fin` o en el inicio del cierre).

## Plantilla «Revelación» (`revelacion.py`) · aprobada por Fabricio 11 dic 2026

Toma de 5 s para mostrar «así se vería amoblado»: parte de la foto real (mejorada) y un barrido diagonal de luz revela la versión amoblada con IA, con acercamiento lento.

```
python3 kit/inm/revelacion.py --antes real.jpg --despues amoblada.jpg --salida revelacion.mp4
```

- «después» se alinea solo sobre «antes» (no salta el cuarto). `--sin-alinear` si ya vienen alineadas.
- Sale del tamaño de «antes», 30 fps, sin audio. El Editor la mete como una toma más.
- **Siempre** con la etiqueta en pantalla «Amoblado con IA, de referencia» mientras se vea lo amoblado.
- La foto amoblada debe respetar el espacio real (mismo tamaño, ventanas, piso y lámparas); si inventa cosas, no se usa.

## Cadena fija del Editor (`cadena/`) · fotos → video 3D 9:16, gratis

Corrección de perspectiva y luz → Real-ESRGAN → animaciones 3D (7 movimientos, walkthrough, foto a foto) y
Revelación v2 con etiqueta obligatoria. RIFE solo para clips de Wan. Uso en `cadena/README.md`.
