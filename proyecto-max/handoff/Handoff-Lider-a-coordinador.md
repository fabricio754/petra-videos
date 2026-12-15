# Handoff: del Líder («Fuente de mamás») al coordinador nuevo

3 dic 2026. Complementa a `Resumen-chat-Fuente-de-mamas.md` y `Fichas-de-agentes-Soy-Petra.md`, que están en esta misma carpeta. Si algo choca, manda este documento.

## 1. Cómo trabaja Fabricio (lo más importante)

- **Quiere que Claude lo haga todo.** No le pases tareas: nada de «pega este texto», «aprueba esta tarea» o «enciende esto». Si de verdad algo solo lo puede hacer él, dile exactamente qué y por qué, en una sola línea.
- **Lo que solo hace Fabricio:**
  - Pegar claves y tokens. Claude no escribe secretos.
  - Dar su «sí» a todo lo que cueste plata.
  - Activar la pauta, escribiendo «activar».
  - Hacer cambios en producción de la web o de la plataforma (soypetra.com, petra-inmuebles).
  - Juntar PR, salvo que diga «ok».
- **Lo que Claude puede hacer sin preguntar:**
  - Cambiar páginas de Notion, siempre agregando o actualizando, nunca reescribiendo.
  - Crear, ajustar y apagar tareas programadas.
  - Cambiar variables de entorno en Render que no sean claves (regla del 2 dic).
  - Lanzar corridas reales de los agentes.
- **Pruebas = corridas reales.** Nunca «modo prueba». Él lo pidió así el 1 dic.
- **No revisa nada antes de publicar.** Mira resultados y lee solo lo que Claude le manda, no la Bitácora.
- **El flujo manda.** El chat no escribe guiones ni parrillas: arregla el agente que falló. Si algo sale mal, pregúntate a qué agente le toca, no se lo cargues al Estratega ni al Guionista por defecto. Esto se lo corrigió dos veces al Líder.
- **Cómo le gusta que le escriban:** respuestas cortas y simples, sin jerga. Cuando no entiende algo lo dice («no entendí»), y entonces hay que explicarlo más simple y con un ejemplo. No le resumas cosas viejas como si fueran nuevas; por ejemplo, el mapa del 24 nov ya no vale.
- **Cuando dice «para», es para todo, de inmediato.** Ante la duda, pregunta una vez y sigue con lo recomendado, salvo que no se pueda deshacer.
- La creadora es **Del Mar**, nunca «Valentina». **Petra Inmobiliaria** es otro proyecto: no la mezcles ni toques sus cuentas.

## 2. Reglas firmes (no se cambian sin Fabricio)

- Meta: **100 interesadas orgánicas al mes**, unas 25 por semana. Una interesada es una mamá que escribe al WhatsApp de Del Mar (318 141 9767) o que comenta con intención. El corte es el 15 dic.
- Publicación: **3 videos al día, de lunes a viernes**, a las 10 a. m., 1 p. m. y 6 p. m. Va el mismo video en las 4 redes y no se desprioriza ninguna.
- **Del Mar solo graba clips**, de lunes a viernes y antes de las 4 p. m. Habla a cámara cuando la receta lo pide, y **la cara del bebé sí se puede mostrar**.
- **Nunca se fijan comentarios. Nunca se usa sonido en tendencia en TikTok.** Kernel Hobbyist quedó descartado.
- **Las métricas salen de cada red o de su API, nunca de Metricool.** Si falta un dato, se escribe «sin dato»; nunca se inventa.
- **Comunidad y Métricas trabajan solo por API.** El único agente con el Chrome del iMac es el Difusor.
- **Los agentes ven los videos ellos mismos** con `ver_video` (Petra Social). No se usa otra IA para describirlos (ni Gemini ni Apify AI).
- Cifras permitidas: solo «$50.000 por visita» y «$100.000 por conjunto activado», en máximo 1 de cada 3 videos. Nada de calculadoras ni sumas.
- **Pauta:** es para conseguir mensajes, no vistas. Se activa solo cuando Fabricio escribe «activar».
- El Buscador encuentra unas 15 palabras candidatas y **el Estratega elige las 5 de la semana**. Fabricio decidió dejarlo así.
- Cada agente copia su respuesta en su fila de la Bitácora. Así el Líder puede leer cómo le fue.

## 3. Estado de los agentes y de sus tareas (3 dic, 8:15 a. m.)

| # | Agente | Tarea encendida | Horario (Bogotá) | Estado |
|---|---|---|---|---|
| 1 | Buscador | 00 Buscador (API, 4 redes) | lun 9:13 | ✅ probado 1 dic |
| 2 | Cazador | 03 Cazador (API, sin Chrome) | L/Mi/V 9:27 | ✅ probado 1 dic |
| 3 | Desarmador | 02b Desarmador (ver_video) | L/Mi/V 10:17 | ✅ probado 1 dic |
| 4 | Estratega | Petra 13 | lun/jue 10:23 | ✅ probado. Hoy cierra la A/B EXP-TR-6 y decide los formatos |
| 5 | Guionista | Petra 04 | L/Mi/V 11:07 | 🟡 prueba en modo prueba. **Revisar su corrida real del 2 dic** antes de repetirlo |
| 6 | Estilista | Petra 03 | vie 9:07 | ✅ corrió hoy. Fabricio aprobó v7a «Cierre QUIERO grande» para el video de las 6 p. m. del 7 al 11 dic |
| 7 | Productor | Petra 05 | vie 1:07 p. m. | ⏳ su corrida real es mañana, viernes. No adelantarla |
| 8 | Catalogador | Petra 01 | L–V 3:41, 4:41 y 7:41 p. m. | ⏳ se prueba hoy en su horario |
| 9 | Editor | Petra 06 | L–V 5:07 p. m. | ⏳ se prueba hoy en su horario |
| 10 | Publicador | Petra 07 (Metricool, nube) | dom–jue 9:13 p. m. | ⏳ Facebook todavía sin botón de WhatsApp (ver sección 5) |
| 11 | Comunidad | 09 Comunidad API | L–V 11:31 a. m. y 6:31 p. m. | 🟡 TikTok oculta todas nuestras respuestas desde el 24 nov |
| 12 | Difusor | Petra 14 (iMac) | L–V 2:17 p. m. | ⚠️ sigue activo, por decisión de Fabricio. Se decide el 8 dic |
| 13 | Métricas | Petra 08, 12 y 11 (nube) | 7:13 a. m. (mar–vie), 9:30 p. m. (lun–jue) y lun 10:43 | 🟡 ya por API. Falta la retención de YouTube |
| — | Supervisor | Claude Líder · Reporte diario | todos los días 7:35 a. m. | Su prompt está desactualizado (ver sección 5) |

**Tareas apagadas a propósito, que no hay que encender:**
- Las de Chrome y Kernel: Buscador, Cazador, Comunidad, Métricas y Publicador TikTok con sonido.
- El Desarmador viejo.
- Las 3 de Métricas del iMac.
- La 07f del iMac, que por dentro fija comentarios.
- Los recordatorios «Estratega → Guionista → Productor» y «Revisar primera corrida 07f».

## 4. Herramientas y sus límites

- **Notion** («PETRA · Producción de contenido») es la memoria compartida. Se agregan o actualizan filas y secciones, nunca se reescriben páginas. Muchas páginas tienen capas viejas que se contradicen; la limpieza se hace después de las pruebas.
- **Petra Social** (`petra-social-api-prod` en Render, plan Starter de USD 7, repo `petra-videos/social-api`): comentarios y métricas de YouTube, Instagram y Facebook, más `ver_video`. El token de Meta **no tiene `pages_manage_posts`**, así que no publica en Facebook.
- **TikTok Social:** comentarios y métricas de TikTok.
- **Apify** (Starter, USD 19): búsquedas en Instagram, Facebook y TikTok, y la descarga dentro de `ver_video`. Máximo USD 0,50 por llamada.
- **Metricool:** solo para programar publicaciones, nunca para analítica.
- **ElevenLabs:** voz clonada de Del Mar y transcripción.
- **GitHub `petra-videos`:** el kit del Editor y del Estilista, y los videos (rama `videos`).
- **Drive:** carpetas «Videos Borrador» y «Parrillas Del Mar (PDF)».
- **Render:** el contador de WhatsApp (petra-staging) y la API.
- **Chrome del iMac:** depende de que el iMac esté prendido, con la app de Claude abierta. Úsalo solo cuando no haya API, y nunca para Comunidad ni para Métricas.

## 5. Errores de hoy y cómo evitarlos

1. **Se le pasaron tareas a Fabricio**, como pegar prompts en el iMac o aprobar la 07f. Se evita haciéndolo Claude desde la nube.
2. **Se armó una tarea con un prompt viejo.** La 07f decía «Facebook Business Suite», pero por dentro fijaba comentarios. Antes de encender una tarea, **lee su prompt completo**, no solo el nombre.
3. **Corridas dobles:** se adelantó a hoy la corrida del viernes del Guionista y del Productor sin quitar la de mañana. Nunca dispares una tarea que ya va a correr sola en su horario de esa semana.
4. **Se le respondió a Fabricio con información vieja:** el mapa del 24 nov y «Métricas ya mide por API» antes de que fuera cierto. Revisa el estado real (tareas, Bitácora, Notion) antes de afirmar algo.
5. **Se propuso responder desde Chrome en TikTok**, saltándose la regla de Comunidad. Además no lo arregla, porque TikTok oculta todos nuestros comentarios. El problema de fondo es la verificación de la empresa.
6. **Se usó para Soy Petra una guía hecha para Petra Inmobiliaria.** Revisa que cada material sea de Soy Petra. El NIT 902122514 sí es correcto, porque es de SOY PETRA S.A.S.

## 6. Pendientes, en orden

1. **Hoy:** que el Estratega cierre la A/B a las 10:23 y que el Catalogador, el Editor y el Publicador corran en su horario. Después hay que juzgar cada uno contra su ficha.
2. **Verificación de la empresa en TikTok**, con el RUT y el certificado de SOY PETRA S.A.S. y el NIT 902122514. Desbloquea los comentarios ocultos y el botón de contacto, y es lo que más pesa para conseguir interesadas.
3. **Facebook con botón de WhatsApp.** La Graph API no lo permite en publicaciones orgánicas; solo se puede desde Business Suite. El hilo «Revisar botón de WhatsApp en Facebook» propone manejar Business Suite desde la nube, con una página puente en soypetra.com para cargar el video. Esa página toca la web en producción, así que necesita el «sí» de Fabricio.
4. **Supervisor:** actualizar su prompt desde su propio hilo. Hay que quitar la excepción de Chrome (salvo para el Difusor) y el «primer comentario Comenta QUIERO», y agregar al Buscador y al Estilista.
5. **Mañana, viernes:** las corridas reales del Guionista (11:07) y del Productor (1:07). El Productor manda la parrilla y el texto de WhatsApp a Del Mar.
6. **Revisar a Comunidad:** que clasifique todos los comentarios y que no repita textos.
7. **Limpiar las páginas de Notion** después de las pruebas: las capas de Chrome y Kernel, las de la cara del bebé, lo de «Del Mar no habla», el comentario fijado y los horarios viejos.
8. **Fechas:** 8 dic, Difusor y los 3 experimentos; 11 dic, variante v6a (y v7a); 15 dic, corte de las 25 interesadas por semana.
