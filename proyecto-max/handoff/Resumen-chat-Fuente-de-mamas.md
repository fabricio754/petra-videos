# Resumen del chat «Fuente de mamás» (proyecto anterior)

Leído completo: 1.397 mensajes, del 4 nov al 2 dic 2026 (hora Bogotá). Solo lectura, no se cambió nada.

## 1. Rol
Aunque se llama «Fuente de mamás», era el **chat «Líder»**: el chat principal donde Fabricio decidía todo lo de Soy Petra y Claude armaba, ajustaba y supervisaba al equipo de agentes programados. Objetivo del negocio: que mamás escriban al WhatsApp de Del Mar (318 141 9767) y se vuelvan Agentes Petra. Meta fijada: **100 interesadas orgánicas al mes (~25/semana)**; hoy casi 0.
Alcance: solo redes sociales y digital (lo demás lo ve Fabricio con otra persona). Petra Inmobiliaria va en proyecto aparte, sin mezclar.

## 2. Cómo trabajaba
- **Memoria compartida en Notion** («PETRA · Producción de contenido»): Marca y reglas (playbook que todos leen), página «Agentes» y una por agente, Bitácora, Calendario, Banco de clips, Banco de virales, Banco de palabras, Métricas, parrillas. Notion Business ya pagado.
- **Flujo de 13 agentes** (tareas programadas en el proyecto, hora Bogotá):
  1. Buscador (lun 9:13): palabras clave, unas 15 candidatas. TikTok Social y Petra Social para TikTok/YouTube, Apify para IG/FB.
  2. Cazador (L/Mi/V 9:27): virales (≥1 M vistas), 10 por ronda, los ve con `ver_video`.
  3. Desarmador (L/Mi/V 10:17): receta de cada viral y versión para Del Mar, más el Radar de tendencias.
  4. Estratega, antes «Analista» (lun/jue 10:23): elige las 5 palabras de la semana, decide experimentos y los formatos (70 % tendencia, 30 % propio).
  5. Guionista (L/Mi/V 11:07): 3 guiones diarios.
  6. Estilista (vie 9:07): plantillas visuales.
  7. Productor (vie 1:07 p. m.): parrilla en PDF + texto de WhatsApp para Del Mar.
  8. Catalogador (L–V 3:41, 4:41 y 7:41 p. m.): registra los clips de Drive «Videos Borrador».
  9. Editor (L–V 5:07 p. m.): arma los videos con voz clonada de Del Mar (ElevenLabs), música y efectos, y los sube a GitHub `petra-videos`.
  10. Publicador (dom–jue 9:13 p. m.): programa en Metricool en las 4 redes, 10 a. m., 1 p. m. y 6 p. m., L–V.
  11. Comunidad (L–V 11:31 a. m. y 6:31 p. m.): responde comentarios y pone «Comenta QUIERO», por API.
  12. Difusor (L–V 2:17 p. m.): grupos de Facebook, usa el Chrome del iMac.
  13. Métricas (diario 7:13 a. m. y 9:30 p. m., semanal lun 10:43): todavía usa Chrome.
  - Además «Claude Líder · Reporte diario» (7:35 a. m.) revisa que todos cumplieron.
- **Herramientas**: Metricool (solo programar, no analítica), API propia **petra-social-api-prod** en Render (repo fabricio754/petra-videos, carpeta social-api: comentarios y métricas de YouTube, Facebook e Instagram, más `ver_video`), conector TikTok Social, Apify Starter ($19), ElevenLabs Creator (clon de voz «Del Mar»), Drive, GitHub, soypetra.com (petra-web en Render) con enlaces por red `/tt|ig|fb|yt/whatsapp`, y Kernel (navegador en la nube, solo plan gratis).
- **Rutina en el chat**: Fabricio pedía estado o reportes, Claude revisaba la Bitácora y las corridas, relanzaba agentes, mandaba los videos del día siguiente y los PDF para Del Mar, y ajustaba instrucciones en Notion.

## 3. Decisiones clave
- Del Mar (nunca «Valentina») solo graba clips L–V antes de las 4 p. m. Los agentes hacen todo lo demás. Puede hablar a cámara cuando el guion lo pide, y la cara del bebé se puede mostrar.
- Se publica de lunes a viernes, 3 videos al día, el mismo video y audio en las 4 redes. No se desprioriza ninguna red.
- Fabricio no aprueba antes de publicar: revisa resultados y solo lee lo que Claude le manda (no la Bitácora).
- El flujo manda: el chat no escribe guiones ni parrillas, arregla el sistema.
- Las pruebas de agentes son corridas reales, no en modo prueba.
- Métricas salen directo de cada red o API, no de Metricool.
- La pauta es para mensajes (interesadas), no para vistas o seguidores. Solo se activa cuando Fabricio escribe «activar».
- Fuera: sonido en tendencia de TikTok, fijar comentarios y Kernel Hobbyist ($30). Comunidad pasó a API. Notion se queda (no migrar al panel por ahora).
- Nueva regla (2 dic): Claude puede cambiar variables de entorno en Render, salvo claves o tokens, que pega Fabricio.

## 4. Pendientes
- **Seguir probando el flujo en corridas reales.** Ya se probaron Buscador, Cazador, Desarmador, Guionista y Estratega. Faltan Productor (era el siguiente), Estilista, Catalogador, Editor y Publicador, y revisar cómo le fue a Comunidad.
- **Pasar Métricas a API** (Petra Social y TikTok Social). Es el último que depende del Chrome del iMac, junto con el Difusor.
- **Difusor**: decidir el 8 dic si sigue. Facebook bloqueó 3 inicios de sesión, revisar la seguridad.
- **Prueba A/B del mensaje**: el Estratega la cierra el jueves 3 dic. El emocional va ganando (4 contra 0 comentarios con interés).
- **De Fabricio**: documentos para verificar la empresa en TikTok (botón de contacto). Ya puede borrar la vista temporal `public.soy_petra_social_tokens`.
- 15 dic: revisar si vamos camino a 25 interesadas por semana o cambiar el enfoque.
- Opcionales: contar los WhatsApp de Del Mar en el panel, y los videos fijados o la serie «Día N» en los perfiles.
