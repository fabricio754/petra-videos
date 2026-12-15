# Inventario de herramientas · SP e INM (14 dic 2026)

## 1. Del curso AvatarHype
| Herramienta | Para qué | Costo aprox. |
|---|---|---|
| GPT Image 2 (ApiMart) | Imágenes: avatar, escenas, restaurar, amoblar | US$0,015 c/u |
| Nano Banana Pro (Flow) | Imagen, comparación | Gratis (plan Flow) |
| Omni Flash (Flow / ApiMart) | Clip que HABLA (lip sync) | Gratis en Flow · US$0,25 por clip de 4 s en ApiMart |
| Grok Imagine 1.5 (ApiMart) | Clip que NO habla ("NO TALKING.") | US$0,115 por clip de 6 s (con o sin último cuadro) |
| Veo 3.1 (ApiMart) | Si Omni bloquea | ~US$0,23 |
| KIE | Alternativa a ApiMart | — |
| ElevenLabs | Voz en off, voz clonada, diseñar voces, transcribir (nuestro conector es el restringido: sin música ni video) | Créditos del plan |
| Agente 6C (skill-6c.md) | Prompt del avatar desde foto real | Gratis |
| Estratega (skill-estratega.md) | Ángulos y guion clip por clip | Gratis |
| Ads Image Architect (skill-imagenes-estaticas.md) | Imágenes estáticas para pauta | Gratis + GPT Image 2 |
| Biblioteca de prompts | Prompts a copiar | — |
| Quitar marca de agua | Clips de Flow/Veo | Gratis |
| Character sheet 3×3 | Identidad cuando gira o se ve lejos | US$0,015 |
| Librería de audio (avatarhype/audio, ~390) | Música y SFX con índice | Gratis |
| Sistemas AvatarHype (MCP) | Edición con IA, Reels desde cero, Web a video | Pagado; falta instalar (login de Fabricio) |
| Flow + Content Planner | Bono 12 meses | Activo |
| CapCut | Edición (lo reemplaza nuestra plantilla) | Gratis |

**Técnicas de edición del curso:** clips de Grok de 2–3 s, acelerar siempre, cortar finales, transición «Mix» sutil, zoom con keyframes, capa de realismo (grano, nitidez baja, temperatura) sobre todo el video, clips solapados en podcast, quitar marca de agua de Flow.

**Formatos del curso (kit-formatos-inm.md):** 1 Presentadora en la esquina ★ · 2 UGC hablado con fotos donde señala · 3 Recorrido con ella en escena · 4 Voz en off «un día viviendo en…» · 5 Podcast / Dualcast · 6 Trend · 7 Imágenes estáticas para pauta.

## 2. Recetas y kit propios
- Plantilla de video tipo 3 (inm-videos/kit): tomas, textos, transiciones (incl. Mix), luz, capa de realismo, revelación.
- Scripts 311 (tipo 1, 2, 3), plantilla revelación del Estilista.
- kit-formatos-inm, receta-presentadora-inm, metodo-avatarhype-notas, documentos-ejemplos, referencias (videos AvatarHype, Sophie 3 tipos).
- Skills de Claude propias: inm-imagenes-curso, inm-animaciones-pixly (Wan en fal), constructor-petra, lider-petra.
- Herramienta Grabadora IA: kit/tomas_ia.py (rama de prueba).
- Repos: petra-videos (SP), petra-inm (media INM, privado), petra-web.

## 3. Conectores
| Conector | Uso |
|---|---|
| Notion | Memoria: Calendario, Métricas, Pauta, Bitácora, fichas de agentes; también calendario y agentes de Notion |
| Google Drive · Gmail | Archivos y correo (Google Calendar instalado pero sin conectar) |
| Metricool | Programar en las 4 redes + historias (Metricool INM: conexión incompleta) |
| Petra Social / Petra Social INM | Métricas Meta y YouTube, comentarios, Google Ads, contador WhatsApp, disparar brazo |
| tiktok social / Tiktok Social INM | TikTok orgánico: publicar, comentarios, tendencias, hashtags |
| TikTok for Business | Pauta TikTok |
| Meta | Pauta Meta, biblioteca de anuncios (competencia), medios IG, catálogos, pruebas A/B |
| Adspirer | Pauta multi-red, anuncios de competencia, embudo |
| Apify | Scraping de virales y web; actor propio «petra-secondaries» |
| Kapso · WhatsApp Business Tools | WhatsApp: inbox, flujos, plantillas (bot principal no se toca) |
| Attio | CRM |
| Apollo.io | Prospección (pide volver a iniciar sesión) |
| Petra Agentes | Conjuntos, inmuebles y media INM |
| Gamma | Presentaciones, docs, imágenes |
| Kernel | Navegador en la nube |
| Render | Servicios, logs, deploys, base de datos (puede cambiar cosas; por regla solo leemos) |
| Pixly | Conectado, ya no se usa (regla de Fabricio) |
| Claude Docs · Artifacts | Documentos y páginas publicables |

## 4. Capacidades de Claude
- Tareas programadas y recordatorios (agentes SP, Grabadora IA a demanda).
- Hilos del proyecto y subagentes para investigar; deep-research.
- Skills: dataviz, pdf, xlsx, pptx, docx, docs, google-workspace.
- iMac de Fabricio: acceso a carpetas, Remote Control, Claude en Chrome, navegador integrado, uso del computador.
- Difusor (grupos de Facebook desde Chrome del iMac) y tarea Marketplace INM.

## 5. Agentes programados SP
Buscador, Cazador, Desarmador, Estratega, Guionista, Estilista, Productor, Catalogador, Editor, Publicador, Comunidad, Métricas, Líder, Difusor · Grabadora IA (prueba).

## 6. Para visitas (recomendado, sin usar)
Escaneo 3D Polycam / Scaniverse; foto 0.5x por esquina; video 360°.

## 7. Edición (kit propio, inm-videos/kit)
**Motor de tomas (plantilla-tipo3/motor.py)**
- `push`: video horizontal completo con acercamiento (método Pixly).
- `move`: recorrido de lado a lado.
- `vert`: video vertical con zoom suave.
- `foto`: foto con zoom lento (Ken Burns) y desplazamiento (`centro`, `desliza`).
- `inicio_revelacion` + `revelacion`: cuadro quieto con alejamiento + clip estirado al ritmo.
- Fondo desenfocado para videos horizontales en 9:16.
- Textos: etiqueta blanca redondeada (Inter), precio verde grande, caja de datos con 📍, CTA verde «Comenta CODIGO y te escribo».
- Ritmo: duración en tiempos de la música (1 tiempo = 0,64 s).
- Luz para videos de celular (`luz`), apagable por toma; capa de realismo (`realismo`).
- Audio: música del kit desde un segundo, whoosh por transición, loudnorm −14 LUFS.

**Transiciones (transiciones.py, aprendidas del reel de referencia, mapa-transiciones-reel.md)**
corte · mix (fundido del curso) · flash · flash1 (destello de 1 cuadro) · zoom (acercamiento con desenfoque radial) · zoomluz (avance + sobreexposición) · barrido (lateral) · vertical / bajar · remolino (giro con desenfoque) · derretido (revelación) · espejo · fuga (luz cálida) · golpe de zoom en los golpes de música (`--golpes`) · entrada con zoom (`--entrada`).
Reglas del reel: mitad cortes secos al ritmo; efecto solo al cambiar de zona; no repetir el mismo dos veces seguidas; whoosh en cada efecto; gancho con entrada y cierre con flash. Curso: «Mix» sutil (desvío si se usan las otras).

**Otras herramientas de edición**
- Plantilla revelación del Estilista (SAM + Depth Anything): muebles aparecen uno a uno con paralaje 3D, gratis en CPU.
- Scripts 311: tipo 1 (gancho, voz en off, hoja de personaje, alinear audio), tipo 2 (alinear voz y tomas), tipo 3 (b-roll, revelación).
- Wan en fal (skill inm-animaciones): animar fotos.
- ffmpeg: recortes, velocidad, color (eq, colortemperature), denoise, nitidez, subtítulos, mezcla de audio.
- Hojas de contacto / cuadros numerados (R1–R36) para aprobar tomas.
- Restaurar cuadros de video con GPT Image 2 antes de usarlos.
