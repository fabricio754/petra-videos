# Fichas de los agentes de Soy Petra

**Fuentes:** el chat «Fuente de mamás» (el chat «Líder», hasta el 3 dic) y las páginas de cada agente en Notion («PETRA · Producción de contenido › Agentes»), leídas el 3 dic. Solo lectura: no se cambió nada.
**Horas:** Bogotá.

## Para todos los agentes

- **Objetivo común:** llegar a 100 interesadas orgánicas al mes, unas 25 por semana. Una interesada es una mamá que escribe al WhatsApp de Del Mar (318 141 9767) o que comenta o envía un mensaje con intención.
- **Corte:** el 15 de diciembre. Si los shorts no suman 25 interesadas entre el 24 nov y el 14 dic, se recomienda cambiar el enfoque.
- **Reglas que todos siguen:**
  - Leen «Marca y reglas (leer primero)» y la página «Agentes».
  - Solo agregan o actualizan filas.
  - Al terminar, dejan **una fila en la 📒 Bitácora de agentes**. Desde el 1 dic copian ahí su respuesta final completa, para que el Líder pueda leerla.
- **Cifras permitidas:** solo «$50.000 por visita» y «$100.000 por conjunto activado».
- **Desde el 1 dic:** se puede mostrar la cara del bebé, y Del Mar habla cuando la receta lo pide.
- **Lo que nadie hace:**
  - No se fijan comentarios.
  - No se usa sonido en tendencia.
  - No se pone la etiqueta de IA.
  - No se activa pauta, salvo que Fabricio escriba «activar».
- **Experimentos:** las notas **EXP-TR-N** que deja el Estratega al final de cada página mandan mientras el experimento esté «En curso».
- **Ojo:** muchas páginas de Notion tienen capas de «CAMBIO» encima de instrucciones viejas que se contradicen. Las de arriba mandan, pero conviene limpiarlas (ver pendientes generales).

---

## 1. Buscador (palabras clave)

- **Objetivo:** encontrar las frases exactas que las mamás escriben en el buscador de cada red, para ganar tráfico por búsqueda.
- **Cuándo:** lunes a las 9:13. Notion dice 8:37; la tarea se movió el 1 dic.
- **Funciones:**
  - Junta de 15 a 30 palabras por semana desde unos temas semilla (trabajo desde casa, ingresos extra, mamá emprendedora…).
  - Guarda cada una con su red, volumen, contenido faltante, intención e idea de video.
  - Marca unas 15 como «Candidata».
  - Desde el 1 dic **ya no elige las 5 de la semana**: eso lo hace el Estratega.
- **Resultado esperado:** filas nuevas en el Banco de palabras de las 4 redes, sin duplicados, y unas 15 candidatas marcadas.
- **Cómo saber si funciona:** hay palabras nuevas de esa semana en las 4 redes, cada una con volumen real (no inventado) y con «Candidata» marcada.
- **Herramientas:**
  - Conector **TikTok Social** para TikTok: `discovery_search`, `discovery_search_recommend_get` y `account_user_hashtag_suggestion_get`.
  - Conector **Petra Social** para YouTube: `youtube_buscar` con región CO.
  - **Apify** para Instagram (`instagram-hashtag-analytics-scraper`) y Facebook (`facebook-search-scraper`), con un tope de USD 0,50 por llamada.
  - Notion: 🔤 Banco de palabras y Bitácora.
  - No usa Chrome ni Kernel.
- **Prueba:** ✅ aprobado el 1 dic, en dos corridas.
  1. TikTok y YouTube guardaron 34 palabras con volumen real, por ejemplo #mamatrabajadora con 77.794 publicaciones y 785 M de vistas.
  2. Instagram y Facebook, con Apify, sumaron 23 más, por ejemplo #mamaprimeriza con 3,4 M.
  - Falló en una cosa: elegía las 5 palabras solo por volumen, y dos eran casi iguales. Por eso se pasó esa elección al Estratega.
- **Pendiente:**
  - Primera corrida con la regla de «Candidata»: lunes 7 dic.
  - Verificar que la columna «Candidata» exista en el Banco de palabras.
  - Limpiar los pasos viejos de la página, que todavía hablan de Chrome y de TikTok Studio.

## 2. Cazador (de tendencias)

- **Objetivo:** encontrar los virales del nicho que traen intención y no solo vistas.
- **Cuándo:** lunes, miércoles y viernes a las 9:27.
- **Funciones:**
  - Busca en TikTok, Reels y Shorts.
  - Filtra: viral es 1 M de vistas o más en los últimos 90 días. Si no alcanza, guarda «Casi viral» (100 mil o más y al menos 20 veces sus seguidores).
  - Lee los primeros 50 comentarios y cuenta cuántos muestran intención.
  - **Ve cada video él mismo** y describe el gancho visual, las tomas, el texto en pantalla y el ritmo.
  - Guarda al menos 5 virales por corrida; la meta es 10.
- **Resultado esperado:** al menos 5 virales nuevos por corrida en el Banco de virales, cada uno con números, intención en comentarios y ganchos «vistos» (no «no visto»), marcados como «Top».
- **Herramientas:**
  - **Apify** para TikTok: `clockworks/tiktok-scraper` y `tiktok-comments-scraper`.
  - **Apify** para Instagram: `instagram-hashtag-scraper` e `instagram-comment-scraper`.
  - **Petra Social** para YouTube (`youtube_buscar`) y para ver los videos (`ver_video`, que entrega cuadros y transcripción).
  - Notion: 🧠 Banco de virales.
  - No usa Chrome.
- **Prueba:** ✅ aprobado el 1 dic, en dos corridas.
  1. Guardó 6 virales en unos 5 minutos. Ejemplo: @angelmamamarketin, con 740 mil vistas y 41 de 50 comentarios pidiendo información. Pero no veía los videos.
  2. Fabricio exigió que el agente los vea él mismo, sin otra IA en el medio. Se creó `ver_video` en Petra Social y en la segunda corrida completó los 6 videos con lo visual y guardó 9 más ya vistos.
  - Aprendizaje: los videos con más intención tienen entre 200 y 750 mil vistas y salen de cuentas chicas.
- **Pendiente:**
  - `ver_video` en YouTube: la página del Cazador dice «aún no» y el chat dice que ya funciona. Hay que confirmarlo.
  - Quedan 5 virales viejos en «no visto».
  - Limpiar las capas viejas de la página: Chrome, tubetext y `discovery_video_list`.

## 3. Desarmador

- **Objetivo:** convertir cada viral en una **receta de formato** que el Guionista pueda copiar.
- **Cuándo:** lunes, miércoles y viernes a las 10:17.
- **Funciones:**
  - Ve completos los virales «Top» que aún no están desarmados, máximo 10, primero los de más intención.
  - Saca la receta: tipo de video, estructura segundo a segundo, tomas, ritmo, texto en pantalla, audio, cierre y la «Versión Soy Petra», con las tomas que necesita de Del Mar.
  - Agrupa los formatos que se repiten.
  - Escribe la página «Radar de tendencias AAAA-MM-DD».
- **Resultado esperado:** filas marcadas «Desarmado» con la receta completa y un Radar nuevo en cada corrida.
- **Cómo saber si funciona:** el Radar tiene recetas completas, sin «no visto».
- **Herramientas:**
  - Petra Social, con `ver_video` de hasta 30 cuadros.
  - Notion: Banco de virales y páginas del Radar.
  - Ya no usa yt-dlp, ffmpeg ni ElevenLabs.
- **Prueba:** ✅ aprobado el 1 dic. Desarmó 8 videos viéndolos él mismo y encontró la receta que más se repite, «Sándwich tutorial + Comenta PALABRA» (5 de 8 videos, entre 200 mil y 1,5 M de vistas). También dejó la versión adaptada para Del Mar y avisó solo del riesgo de derechos en una receta de reacción.
- **Pendiente:**
  - Limpiar las instrucciones viejas de la página. Por ejemplo, todavía dice «sin mostrar la cara del bebé».
  - Revisar que el Radar de la corrida de prueba haya quedado completo.

## 4. Estratega (antes «Analista»; también absorbió a «Tráfico»)

- **Objetivo:** decidir con criterio qué hacer para conseguir interesadas, sin que Fabricio tenga que pensarlo.
- **Cuándo:** lunes y jueves a las 10:23. Notion dice 11:23 en algunas partes; se adelantó para que corra antes del Guionista.
- **Funciones:**
  1. **Lunes:** cierra el resultado de las palabras de la semana pasada y elige las 5 «Palabra de la semana» entre las candidatas, cada una con su porqué.
  2. Mide el embudo (vistas → público → intención → clic → conversación → interesada) y encuentra el paso que más se rompe.
  3. Cruza los números con el contenido: los guiones con más y menos intención, los comentarios y los virales.
  4. Decide hasta 3 experimentos con ICE, una sola variable cada uno y la regla de decisión escrita antes de empezar.
  5. Pone en marcha lo que no cuesta plata dejando notas EXP-TR-N en las páginas de los otros agentes. Lo que cuesta plata, tiempo de Del Mar o toca la marca, se lo pide a Fabricio.
  6. **Jueves:** decide los formatos de la semana siguiente y da el visto bueno de contenido.
- **Resultado esperado:** las 5 palabras marcadas, los experimentos actualizados en 🧪 Experimentos de tráfico y un reporte de 8 líneas para Fabricio.
- **Herramientas (solo lee y escribe Notion; no usa Chrome):**
  - Base de conocimiento del Estratega.
  - Banco de palabras.
  - 📊 Métricas por video, más los informes y reportes de Métricas.
  - 💬 Comentarios.
  - Banco de virales y Radar.
  - Calendario de contenido.
  - 🧪 Experimentos de tráfico.
  - Los videos en GitHub (`petra-videos`, rama `videos`), si los necesita.
- **Prueba:** ✅ aprobado el 1 dic, en una corrida real.
  - Cambió 3 de las 5 palabras con datos. Por ejemplo, «mamá emprendedora» trajo 3 de los 7 comentarios con intención, y «trabajo por internet seguro y confiable» responde al miedo a la estafa.
  - Cerró la semana pasada: 8.841 vistas y 1 comentario con interés.
  - Leyó bien la prueba A/B: el mensaje emocional lleva 4 comentarios con intención en 3.923 vistas, contra 0 en 1.867 del concreto.
  - Fallas menores: dejó 2 filas contradictorias en la Bitácora y escribió «confiables» en vez de «confiable».
- **Pendiente:**
  - **Hoy jueves 3 dic:** juzgar EXP-TR-6 (A/B del mensaje) y decidir los formatos de la semana del 7 dic.
  - **8 dic:** evaluar los 3 experimentos de la primera ronda: «QUIERO» con respuesta automática, grupos de Facebook (Difusor) y video largo de YouTube (EXP-TR-5).
  - **15 dic:** recomendación del corte.
  - **Le pide a Fabricio:** los documentos para verificar la empresa en TikTok (ancla de formulario de contacto) y revisar la seguridad de Facebook (3 inicios de sesión bloqueados).
  - **Pendiente de criterio:** el video largo dice «Encontré Petra», pero la Base de conocimiento dice que Del Mar creó Petra.

## 5. Guionista

- **Objetivo:** escribir los guiones que el Editor convierte en 3 videos diarios.
- **Cuándo:** lunes, miércoles y viernes a las 11:07.
- **Funciones:**
  - Siempre deja 3 guiones en «Guion listo» por día hábil.
  - Reparte 70 % tendencia (copia el formato del viral, no solo el tema) y 30 % control, que es la serie «Día N» de la 1 p. m.
  - Usa el gancho que dejó el Desarmador tal cual.
  - Pone la palabra de la semana en los primeros 5 segundos.
  - Escribe el texto palabra por palabra si Del Mar habla.
  - Describe las tomas en palabras (sin códigos de clips), el «Ánimo musical» y los efectos.
  - Usa las dudas reales de 💬 Comentarios.
  - Pone una cifra en máximo 1 de cada 3 guiones.
  - Deja listos el texto de la publicación, los hashtags y el título de YouTube.
  - Escribe 1 video largo de YouTube por semana (experimento).
- **Resultado esperado:** 3 guiones por día en el Calendario de contenido, cada uno con su viral de referencia y su receta.
- **Herramientas (solo Notion):**
  - Calendario de contenido.
  - Banco de virales y Radar.
  - Banco de palabras.
  - Métricas por video.
  - 💬 Comentarios.
  - Patrones y ganchos.
  - La sección de Aprendizajes de su propia página.
- **Prueba:** 🟡 aprobado con fallas («7 de 10»). Se probó el 1 dic en modo prueba, no en corrida real.
  - **Bien:** copió el formato del viral, hizo hablar a Del Mar en frases de 3 a 5 segundos, usó «aquí en Colombia» porque lo pedían los comentarios, se cuidó de no poner la calculadora con una cifra prohibida, y el Día 18 quedó bueno.
  - **Mal:** abrió con una pregunta (en nuestros datos, la pregunta retiene 38 % a los 3 segundos y el dolor 66 %), copió códigos de clips sin revisarlos y no leyó los comentarios.
  - **Qué se cambió:** ahora usa el gancho del Desarmador, revisa su guion contra los Aprendizajes y deja los clips al Productor y las dudas del público a Comunidad.
- **Pendiente:**
  - Ver la primera **corrida real** con las reglas nuevas: el 2 dic a las 11:07, con las 5 palabras del Estratega.
  - Limpiar la página, que tiene muchas capas contradictorias. Por ejemplo, la base todavía dice «nunca la cara del bebé» y «voz IA por defecto».

## 6. Estilista

- **Objetivo:** que la edición siga lo que funciona: patrones visuales virales convertidos en variantes de la plantilla.
- **Cuándo:** viernes a las 9:07.
- **Funciones:**
  - Junta evidencia: la edición de los virales, la retención de nuestros videos y los comentarios de estilo de Fabricio.
  - Programa 1 o 2 variantes en el kit (rama `estilista/AAAA-MM-DD`, y luego merge a main).
  - Hace un video de muestra.
  - Define la prueba A/B en la página del Editor.
  - Si una variante gana, la vuelve plantilla oficial.
- **Resultado esperado:** una variante lista y en prueba cada semana, o el veredicto de la anterior.
- **Herramientas:** GitHub `fabricio754/petra-videos` (kit de edición en Python y ffmpeg), Métricas por video, Banco de virales y búsqueda web.
- **Estado:** ⏳ sin probar en el flujo nuevo. Antes funcionaba:
  - Variante v5a «Gancho instantáneo»: en prueba del 23 nov al 2 dic.
  - Variante v6a «Título fijo»: lista el 27 nov y en prueba desde hoy, 3 dic, en el video de la 1 p. m.
- **Pendiente:**
  - Veredicto de v5a frente a v4: estaba previsto para el 30 nov y no se ve registrado.
  - Medición de v6a: viernes 11 dic.
  - Su página no se actualiza desde el 27 nov.

## 7. Productor

- **Objetivo:** que Del Mar sepa exactamente qué grabar.
- **Cuándo:** viernes a la 1:07 p. m.
- **Funciones:**
  - Arma la parrilla de la semana siguiente desde las «Tomas que pide la receta» de cada guion.
  - Busca cada toma en el Banco de clips: si existe una buena que no se usó en 2 semanas, escribe «reutilizar CXX»; si no, la pide.
  - Pone las frases exactas a cámara cuando Del Mar habla.
  - Confirma que las tomas marcadas «¿existe?» se puedan grabar. Si no, avisa al Guionista.
  - No repite tomas en la semana y graba los cierres solo los lunes.
  - Genera un PDF de 1 o 2 páginas en Drive y el texto para WhatsApp.
- **Resultado esperado:** una subpágina «Semana del…» con un PDF nuevo cada viernes en Drive «Parrillas Del Mar (PDF)».
- **Herramientas:**
  - Notion: Calendario, Banco de clips y la página «🗓️ Parrilla semanal de clips».
  - Google Drive.
  - Chrome headless o wkhtmltopdf para el PDF.
- **Estado:** ⏳ sin probar con las reglas del 1 dic. Funcionó el 30 nov, cuando entregó la «Parrilla Del Mar 01-07 dic».
  - En esa entrega no dejó el texto de WhatsApp en Notion.
  - **Era el siguiente en la lista de pruebas.**
- **Pendiente:**
  - Probarlo en corrida real.
  - Corregir en la página la regla vieja de «subir antes de la 1:00 p. m.»: lo vigente es antes de las 4:00 p. m.
  - Pedir en cada parrilla el video largo, mientras siga el experimento.

## 8. Catalogador

- **Objetivo:** que cada clip que sube Del Mar quede registrado y listo para el Editor.
- **Cuándo:** de lunes a viernes a las 3:41, 4:41 y 7:41 p. m. Notion dice «cada 2 horas».
- **Funciones:**
  - Lista la carpeta de Drive «Videos Borrador» y la compara con el Banco de clips.
  - Descarga cada clip y lo revisa con ffprobe (detecta HDR).
  - Saca cuadros cada 0,25 s y describe qué se ve.
  - Marca los «Segundos útiles» solo donde la acción ya está pasando.
  - Transcribe solo las frases a cámara de menos de 40 segundos.
  - Pone etiquetas y calidad.
- **Resultado esperado:** cada clip subido aparece en el Banco de clips el mismo día, con código CXX y segundos exactos.
- **Herramientas:** Google Drive (búsqueda y descarga con curl), ffmpeg y ffprobe, ElevenLabs (`creative_transcribe_audio`) y Notion (🎞️ Banco de clips).
- **Estado:** ⏳ sin probar en el flujo nuevo. Venía funcionando (registró C35–C46 y C61–C81).
  - Fabricio detectó que marcaba el tramo **justo antes** de la acción. Se corrigió el 30 nov con cuadros cada 0,25 s.
- **Pendiente:**
  - Comprobar que los segundos útiles ya salgan bien.
  - Corregir los clips de cierre viejos.
  - Quitar de la página la regla vieja de «cara del bebé = No usar».

## 9. Editor

- **Objetivo:** convertir los guiones en 3 videos terminados del siguiente día hábil.
- **Cuándo:** de lunes a viernes a las 5:07 p. m. Del Mar sube antes de las 4 p. m.
- **Funciones:**
  - Toma los 3 guiones con fecha del siguiente día hábil.
  - Elige clips del Banco, priorizando los de hoy y sin repetir en la semana.
  - Convierte el HDR a SDR.
  - Pone la voz: voz IA de Del Mar en ElevenLabs (una sola toma, guardada para reutilizar) o su voz real.
  - Pone música de `kit/musica/<ánimo>`, sin repetir pistas en la semana, y efectos de `kit/sfx` con «sello-petra» en el cierre.
  - Usa la plantilla Postcard o la receta del viral.
  - Pone el WhatsApp 318 141 9767 en la tarjeta final.
  - Aplica la variante A/B en el video de la 1 p. m.
  - Revisa la calidad: cuadros, texto duplicado y -14 LUFS.
  - Sube el mp4 y la portada a GitHub (rama `videos`) y pasa la pieza a «Editado».
  - Si llega el archivo LARGO, edita el video largo de YouTube.
- **Resultado esperado:** 3 mp4 en GitHub, las piezas en «Editado» y los enlaces en la Bitácora.
- **Herramientas:** GitHub `petra-videos` (kit con `editar.py`), Google Drive, ElevenLabs (voz `LMY1kcosG5liJ1qhRUpk` y transcripción), ffmpeg y Notion (Calendario y Banco de clips).
- **Estado:** ⏳ sin probar en el flujo nuevo, pero funciona a diario.
  - Problemas vistos: armó videos con clips de respaldo porque corrió antes de que Del Mar subiera los suyos, y la voz y las letras no estaban sincronizadas en C1 (30 nov).
  - Solo obedece lo que está escrito en su página, no órdenes sueltas.
- **Pendiente:**
  - Probarlo en corrida real.
  - Confirmar que la biblioteca de música y los efectos se estén usando.
  - Borrar la orden de una sola vez del 30 nov («rehacer los del 1 dic»), que sigue en la página.
  - Editar el video largo que Del Mar graba hoy.

## 10. Publicador

- **Objetivo:** programar los videos del Editor en las 4 redes.
- **Cuándo:** de domingo a jueves a las 9:13 p. m.
- **Funciones:**
  - Programa en Metricool los videos «Editado» de mañana a las 10 a. m., 1 p. m. y 6 p. m., con su portada.
  - Hace un post para Instagram, TikTok y YouTube, y otro aparte para Facebook.
  - Pone el WhatsApp en la primera línea del texto, las señales de Colombia (#Colombia, #Bogotá) y la palabra clave en la primera línea y en el título de YouTube.
  - **Desde el 2 dic, Facebook va por Meta Business Suite con el botón de WhatsApp**, que necesita el Chrome de Fabricio.
  - Revisa los posts en error y programa el video largo solo en YouTube.
- **Resultado esperado:** 3 piezas en «Programado» y 0 posts en error.
- **Herramientas:**
  - **Metricool** (`createScheduledPost`, marca 7847708).
  - Notion (Calendario).
  - Chrome de Fabricio para Facebook con el botón de WhatsApp.
  - TikTok for Business, para detectar videos subidos directo.
- **Estado:** ⏳ sin probar en el flujo nuevo, pero funciona.
  - El 1 dic, los videos de ese día y los 9 del día anterior salieron sin errores.
- **Pendiente:**
  - Confirmar si la subida de Facebook con el botón de WhatsApp está funcionando (prueba del 2 al 8 dic, con Chrome).
  - Quitar de la página las secciones de comentario fijado y de sonido en tendencia, que ya no se usan.

## 11. Comunidad

- **Objetivo:** que ninguna mamá interesada se quede sin respuesta y que cada comentario quede clasificado.
- **Cuándo:** de lunes a viernes a las 11:31 a. m. y 6:31 p. m.
- **Funciones:**
  - Lee los comentarios de los últimos 3 días en las 4 redes.
  - Responde en público a todo comentario con intención con el WhatsApp de Del Mar, variando el texto. En Instagram y Facebook, además, Meta envía el privado automático del «QUIERO».
  - Publica el comentario de marca «Comenta QUIERO o escríbeme al WhatsApp 318 141 9767», sin fijarlo.
  - Registra **todos** los comentarios en 💬 Comentarios con su tipo (Interés, Pregunta, Duda u objeción, Saludo, Crítica o spam). El Guionista y el Estratega los leen.
  - Máximo 10 respuestas por corrida.
- **Resultado esperado:** el comentario de marca en cada video, ningún «QUIERO» sin responder y todos los comentarios clasificados.
- **Herramientas:**
  - **Petra Social** para YouTube, Facebook e Instagram: `youtube_comentarios`, `youtube_responder`, `meta_publicaciones_recientes`, `meta_comentarios` y `meta_responder`.
  - **TikTok Social** para TikTok: `account_user_post_list_get`, `account_user_comment_list_get` y `account_user_comment_reply_create`.
  - Notion: 💬 Comentarios.
  - Prohibido usar Chrome o Kernel.
- **Estado:** 🟡 se creó por API el 1 dic, pero **falta revisar cómo le fue**.
  - Antes fallaba por sesiones equivocadas en Chrome: TikTok con la cuenta de Petra Inmobiliaria y YouTube con otra cuenta.
- **Pendiente:**
  - Revisar sus corridas del 2 y 3 dic.
  - Confirmar que clasifica todos los comentarios y que no repite el mismo texto (TikTok lo marca como spam).
  - Limpiar la página, que tiene capas de Chrome y Kernel que ya no aplican.

## 12. Difusor (grupos de Facebook)

- **Objetivo:** llevar los videos a grupos de Facebook de mamás de Colombia. Es el experimento EXP-TR-4.
- **Cuándo:** de lunes a viernes a las 2:17 p. m.
- **Funciones:**
  - Comparte el video de la 1 p. m. en un máximo de 5 grupos al día, **solo como la Página Soy Petra**, con textos distintos y respetando las reglas de cada grupo.
  - Pide unirse a grupos nuevos.
  - Lleva la lista en «📋 Grupos de Facebook».
  - Ante cualquier aviso de Facebook, se detiene y anota «ALERTA».
- **Resultado esperado:** de 3 a 5 publicaciones en grupos al día.
- **Herramientas:** **el Chrome de Fabricio** (es el único agente que necesita navegador) y Notion (Grupos de Facebook y Bitácora).
- **Estado:** ⚠️ con problemas.
  - Estuvo detenido varios días por la sesión de Facebook, y hubo 3 inicios de sesión bloqueados.
  - Facebook le devolvía el perfil personal al intentar unirse a grupos como la Página.
  - Regla escrita antes de empezar: si al 1 dic ningún grupo había aceptado a la Página, el experimento queda «No concluyente».
- **Pendiente:**
  - **El 8 dic se decide si sigue.**
  - Pasarlo a Kernel requeriría el plan Hobbyist, de USD 30 al mes, por la IP de Colombia. Por ahora se descartó.

## 13. Métricas (antes «Analista»)

- **Objetivo:** ser la única fuente de los números, sin opinar.
- **Cuándo:**
  - Todos los días a las 7:13 a. m.
  - Informe diario a las 9:30 p. m., de lunes a jueves.
  - Reporte semanal los lunes.
- **Funciones:**
  - Llena «📊 Métricas por video» a las 2 horas, 24 horas, 48 horas y 7 días de cada video.
  - Cuenta los toques del contador de WhatsApp en Render.
  - Cuenta los comentarios con intención.
  - Lleva el marcador «Interesadas este mes: N / 100».
  - Reporta el % de mujeres y el % de Colombia.
  - Separa los datos por canal de experimento.
  - Escribe el informe diario y el reporte semanal, solo con datos.
- **Resultado esperado:** el informe diario sin «sin dato» y el marcador de interesadas al día.
- **Herramientas:**
  - Según la página «Agentes» (1 dic): **Petra Social** (`youtube_metricas`, `meta_metricas`) y **TikTok Social** (`account_user_post_list_get`, `account_user_get`).
  - Render, para el contador de WhatsApp.
  - Metricool, solo como respaldo.
  - Notion: Métricas por video, informes, 💬 Comentarios y 💸 Pauta.
- **Estado:** ❌ falta pasarlo a API.
  - **Su propia página sigue con las instrucciones de Chrome** (TikTok Studio, YouTube Studio y Business Suite) y no se actualiza desde el 25 nov.
  - En el último mensaje del chat, el Líder dijo que todavía depende de Chrome.
- **Pendiente:**
  - Reescribir su página y su tarea para usar las APIs.
  - Probarlo en corrida real.
  - Fallas anteriores: retención faltante por sesiones de Chrome caídas o equivocadas.

## 14. Supervisor («Claude Líder · Reporte diario»)

- **Objetivo:** que Fabricio lea un solo reporte al día.
- **Cuándo:** todos los días a las 7:35 a. m., también fines de semana.
- **Funciones:**
  - Revisa a cada agente contra lo que debía entregar el día anterior, contando lo que dejó y no lo que dice que hizo.
  - Relanza una vez lo que quedó incompleto. A los agentes con Chrome no los relanza los lunes antes de las 9 a. m. ni los fines de semana.
  - Envía una notificación de 5 líneas: qué funcionó, qué falló, el resultado de ayer, el experimento en curso y qué necesita de Fabricio.
  - Lo que no puede arreglar lo deja en la Bitácora para el Líder.
- **Herramientas:** Notion (sobre todo la Bitácora) y las tareas programadas.
- **Estado:** funciona desde el 1 dic. Ese día reportó 9 de 11 agentes bien; fallaron Comunidad y Métricas por las sesiones de Chrome.
- **Pendiente:** no tiene página propia de instrucciones en Notion; vive solo en la tarea. Habría que documentarlo.

---

## Pendientes generales

1. **Seguir las corridas reales** en el orden del flujo: Productor → Catalogador → Editor → Publicador, y luego revisar Comunidad y pasar Métricas a API.
2. **Limpiar las páginas de Notion:** quitar o archivar las capas viejas que contradicen lo vigente (cara del bebé, «Del Mar no habla», Chrome, Kernel, comentario fijado, sonido en tendencia, horarios). Hoy cada agente tiene que adivinar qué manda.
3. **Ajustar los horarios en Notion** a los de las tareas reales (Buscador 9:13, Estratega 10:23, Comunidad 11:31 y 6:31).
4. **Decisiones con fecha:**
   - Hoy, 3 dic: A/B del mensaje y formatos de la semana.
   - 8 dic: Difusor y los 3 experimentos.
   - 11 dic: variante v6a.
   - 15 dic: corte de las 25 interesadas.
5. **Lo que le toca a Fabricio:** los documentos de verificación de empresa en TikTok y revisar la seguridad de Facebook.

## Mapa de herramientas

| Herramienta | Quién la usa |
|---|---|
| **Notion** (memoria) | Todos. Bases: Banco de palabras, Banco de virales, Radar, Calendario de contenido, Banco de clips, Métricas por video, 💬 Comentarios, 🧪 Experimentos de tráfico, 💸 Pauta, Grupos de Facebook, Bitácora y Base de conocimiento del Estratega |
| **Petra Social** (API propia en Render, `petra-social-api-prod`, repo `petra-videos/social-api`) | Buscador, Cazador, Desarmador (`ver_video`), Comunidad y Métricas, para YouTube, Facebook e Instagram |
| **TikTok Social** (conector oficial) | Buscador, Comunidad y Métricas. La autorización vence hacia el 1 dic 2027 |
| **TikTok for Business** | Publicador (detectar videos) y pauta |
| **Apify** (plan Starter, USD 19 al mes) | Buscador (Instagram y Facebook), Cazador (TikTok, Instagram y comentarios) y transcripción dentro de `ver_video` |
| **Metricool** | Publicador: programar Instagram, TikTok y YouTube. Facebook también, si falla el botón de WhatsApp |
| **ElevenLabs** (plan Creator) | Editor (voz IA de Del Mar) y Catalogador (transcribir) |
| **GitHub** `petra-videos` | Editor y Estilista: kit de edición y videos terminados |
| **Google Drive** | Catalogador y Editor (clips de «Videos Borrador»), Productor (PDF de la parrilla) |
| **Render** | Contador de WhatsApp (petra-staging, para Métricas y el Estratega) y la API Petra Social |
| **Chrome de Fabricio** (iMac) | Solo el Difusor y Facebook del Publicador. Métricas todavía, hasta que pase a API |
| **Kernel** | Sin uso: quedó en el plan gratis |
