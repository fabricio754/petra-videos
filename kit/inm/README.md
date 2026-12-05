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
- `variante`: reservada para las pruebas A/B del Estilista INM (vacía = plantilla base).
