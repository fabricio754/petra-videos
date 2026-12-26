# Kit de edición de Soy Petra (plantilla «Petra Postcard»)

Lo usa el agente **Editor**. Las instrucciones completas están en Notion, en la página «🎬 Editor».

## Preparar la sesión

```bash
git clone --depth 1 https://github.com/fabricio754/petra-videos
bash petra-videos/kit/setup.sh
```

## Editar un video

```bash
python3 petra-videos/kit/editar.py trabajo.json
```

`ejemplo_trabajo.json` es el video v2 aprobado («¿Alguien más se siente así?»). Copia su forma.

El script hace esto:
1. Monta las tomas en 1080x1920 a 30 fps y corrige el HDR solo (PQ y HLG de iPhone).
2. Aplica los efectos Postcard (`postcard.py`):
   - cifras gigantes detrás de Del Mar (`big`);
   - íconos rosados con palabras clave (`icons`);
   - tarjeta final tipo notificación (`end`);
   - número de WhatsApp 318 141 9767 **siempre** en pantalla los últimos 2 s, aunque el guion no traiga `end`.
3. Pone subtítulos: gancho grande arriba y frases de máximo 3 palabras abajo. En los tramos de `ocultar` quita la cifra, porque ya se ve grande.
4. Mezcla la voz con la música (que baja sola cuando hay voz) y normaliza a -14 LUFS.

Una corrida tarda unos 4 minutos por video de 20 s, casi todo en la máscara de persona.

## Recetas de formato (`recetas/`)

Plantillas que copian un formato viral de «📐 Recetas de formato» (Notion). Cada una es un script
propio con su trabajo JSON de ejemplo; no tocan `editar.py` ni `postcard.py` (usan `postcard.py`
solo para el WhatsApp de los últimos 2 s).

- `recetas/pregunta_con_bebe.py` · «Pregunta con bebé» (19 dic 2026, en prueba): una sola toma en
  mano sin cortes, pregunta abierta a las mamás fija en coral con borde blanco al centro (50–66 %
  del alto), línea pequeña «(Para las mamás en Colombia)», sin subtítulos, sonido real + música suave.
  `python3 petra-videos/kit/recetas/pregunta_con_bebe.py trabajo.json` (ver `pregunta_con_bebe.json`).
  Desde el 26 dic acepta `cierre` (tarjeta «Comenta QUIERO y te explico») y `voz` (mp3 de voz IA): sirve
  para cualquier video de una toma + frase fija, como los 10 de EXP-TR-9.
- `recetas/respuesta_a_comentario.py` · «Respuesta a un comentario» (26 dic 2026, en prueba): una sola
  toma selfie sin cortes, globo blanco con un comentario real (sin nombre ni foto) arriba a la izquierda,
  «Mamis 💛» debajo, voz de Del Mar, subtítulos abajo, tarjeta «Comenta QUIERO y te explico» y WhatsApp.
  `python3 petra-videos/kit/recetas/respuesta_a_comentario.py trabajo.json` (ver `respuesta_a_comentario.json`).

## Íconos disponibles (`icons/`)

baby-carriage, briefcase, building, calendar, cash, check, clock, coffee, confetti, door, heart, home, key, map-pin, message-circle, moneybag, phone, qrcode, send, sparkles, star, thumb-up, users, wallet

Para crear más (Tabler Icons, en rosado #FF5C93):

```bash
npm pack @tabler/icons && tar xzf tabler-icons-*.tgz
sed -e 's/stroke="currentColor"/stroke="#FF5C93"/' -e 's/stroke-width="2"/stroke-width="1.6"/' package/icons/outline/NOMBRE.svg > x.svg
rsvg-convert -w 300 -h 300 x.svg -o petra-videos/kit/icons/NOMBRE.png
```

## Reglas que el Editor revisa antes de publicar

- Nunca la cara del bebé.
- Cifras que se pueden decir: $50.000 por visita (la principal), $50.000 por video de zonas comunes, $20.000/mes por libro o cartelera de se vende/se arrienda y $20.000 por referir una mamá Agente Petra.
- Música solo con licencia (Pixabay).
- La creadora es «Del Mar».
