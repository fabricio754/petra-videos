# Lectura de las instrucciones de todos los agentes · 3 dic 2026

Solo lectura: no se cambió nada en Notion ni en las tareas.

**Qué leí directamente:**
- El handoff y las fichas.
- En Notion: «Agentes», «Marca y reglas», «Líder» y las páginas de los 13 agentes (Buscador, Cazador, Desarmador, Estratega, Guionista, Estilista, Productor, Catalogador, Editor, Publicador, Comunidad, Difusor y Métricas).
- Los prompts de las 15 tareas del proyecto, incluida la del Estratega, que está apagada.

**Qué no leí:** «Patrones y ganchos», «Ads», la Base de conocimiento del Estratega y la página «Parrilla semanal».

Lo que marco como **(inferido)** es una conclusión mía, no algo escrito.

## 0. Lo que afecta a todos

Todas las tareas mandan leer primero «Agentes» y «Marca y reglas». Las dos tienen instrucciones viejas.

### «Agentes» (editada el 1 dic)

- **Cinco capas del 1 dic que se contradicen:**
  - 11:15: Kernel para TikTok y YouTube.
  - 11:30: «Métricas con la analítica de Metricool; esto reemplaza "nunca Metricool"».
  - 11:40: Kernel en pausa y vuelta al Chrome.
  - 11:55: vuelve Kernel.
  - 12:35 a 13:10: todo por API.
  - Lo vigente es lo de las 12:35 a 13:10, pero está **al final** de la página, debajo de las capas viejas.
- **Tabla «Equipo de videos diarios», que dice «este cuadro manda»:**
  - Buscador: lun 8:37, con Chrome.
  - Comunidad: 10:04, 1:04 y 6:04, con Chrome.
  - Analista: «nunca Metricool», con Chrome.
  - Catalogador: cada 2 h.
  - No aparecen el Estratega ni el Difusor.
- Las secciones «Chrome» y «Si Chrome se desconecta» aplican a todos, cuando hoy solo el Difusor usa Chrome.
- «Cambio de nombres» dice que Métricas «recupera datos con Chrome».
- «Agente nuevo: Tráfico» dice 11:23.

### «Marca y reglas» (sin cambios desde el 24 nov)

Es la página que más choca con el handoff:

- El framework pide el **comentario fijado** con el enlace.
- «Voz IA fuera de la 1 p. m.» y «Del Mar y el bebé en el primer cuadro» en los 3 videos.
- La regla del 16 nov, «No mostrar la cara del bebé», sigue escrita. La anula el 23 nov, pero sigue ahí.
- «El texto se copia exacto de TikTok; no se agrega nada (ni líneas de contacto)». Hoy el WhatsApp va en la primera línea.
- El Playbook (fila 6) dice «usar el audio en tendencia que trae el Cazador». Hoy está prohibido.
- «Viral = 1 M y 3x la mediana». El Cazador usa 1 M en 90 días o múltiplo sobre seguidores.
- No dice nada de «métricas solo de cada red o su API», ni de Petra Social, ni de «nunca fijar».

### «Líder» (9 nov)

Está entera vieja:
- Fabricio aprueba los guiones.
- Métricas sale de Metricool.
- Investigación con Chrome los lunes.
- Tabla con «Petra:» a las 10:13 y 8:13.

## 1. Por agente

### Buscador
- **Hoy:** junta unas 15 a 30 palabras por API (TikTok Social, `youtube_buscar` y Apify para Instagram y Facebook) y marca unas 15 «Candidatas». Ya no elige las 5.
- **Horario:** tarea lun 9:13. La página dice 8:37.
- **Viejo en la página:** debajo de los CAMBIO siguen los pasos 1 a 9 con Chrome y TikTok Studio. El paso 7 lo manda a marcar las 5 de la semana y los pasos 8 y 9 a anunciarlas. Las reglas hablan de Chrome.
- **Tarea vs. página:** coinciden. La tarea aclara bien qué manda.

### Cazador
- **Hoy:** 5 o más virales por corrida con Apify (TikTok e Instagram) y `youtube_buscar`. Los ve él mismo con `ver_video` y cuenta la intención en 50 comentarios.
- **Horario:** L/Mi/V 9:27. Más abajo la página todavía dice «mié y vie 10:00».
- **Viejo en la página:**
  - 25 nov, punto 5: «desarma lo visual mientras lo ves en Chrome».
  - 23 nov: permiso de Chrome.
  - 18 nov: Chrome, 10 virales, outlier 5x en 7 a 14 días.
  - Pasos con `discovery_video_list`, tiktok-downloader y Creator Search Insights en Chrome.
  - El tubetext tachado sigue en el texto.
  - **Tres definiciones de viral distintas.**
- **Choque entre páginas:** la del Cazador dice que `ver_video` «en YouTube aún no»; la del Desarmador dice que funciona con Shorts.
- **Tarea vs. página:** la tarea manda ver también los Shorts con `ver_video`, cosa que la página niega, y agrega un máximo de 8 llamadas a Apify. Por lo demás coinciden.

### Desarmador
- **Hoy:** ve hasta 10 virales «Top» con `ver_video` (30 cuadros), deja la receta del formato y escribe el Radar.
- **Horario:** L/Mi/V 10:17. Coincide.
- **Viejo en la página:**
  - El paso 5 dice «sin mostrar la cara del bebé».
  - Los pasos 3 y 4 hablan de yt-dlp, ffmpeg y ElevenLabs (anulados).
  - El CAMBIO del 25 nov dice que «el Cazador lo ve en Chrome».
  - El Radar pide «1 audio en tendencia».
  - La receta del 30 nov dice «tomas de Del Mar sin hablar».
- **Tarea vs. página:** coinciden. La tarea anula de forma explícita los pasos 3 y 4.

### Estratega
- **Hoy:**
  - Lunes: elige las 5 palabras.
  - Embudo, ICE y hasta 3 experimentos con notas EXP-TR-N.
  - Jueves: formatos de la semana.
- **Horario:** lun/jue 10:23. **La tarea está APAGADA ahora:** la dispararon a las 8:39 (Bogotá) y la apagaron para que no corriera doble. Hay un recordatorio que la vuelve a encender a las 10:30.
- **Viejo en la página:**
  - «11:23» en las secciones antiguas.
  - «Bitácora: Agente = Analista» en dos secciones, frente a «Estratega».
  - «Máximo 2 experimentos», frente a 3.
  - El buzón y la tabla del 30 nov dicen «Del Mar graba clips sin hablar… voz IA».
  - El rigor (regla 7) y el canal 4 dicen que «ningún agente publica en grupos; lo hace Del Mar», lo que contradice al Difusor.
- **Choques graves en la decisión del 3 dic:**
  - Para el **jue 10 a las 6 p. m.** pide «**calculadora 3 × 50.000**». El handoff y la página del Guionista lo prohíben.
  - EXP-TR-6 queda **sin veredicto, aplazado al lun 7**. El handoff decía que hoy se cerraba.
  - Manda responder en TikTok **sin número** (ver Comunidad).
- **Tarea vs. página:** la tarea solo cita el CAMBIO del 24 nov y el del 1 dic a las 14:10. No menciona la decisión del 3 dic ni el número de experimentos.
- **(inferido) Orden de los lunes:** el Estratega corre a las 10:23 y el reporte semanal de Métricas a las 10:43. Los lunes decide sin el reporte de esa semana.

### Guionista
- **Hoy:** 3 guiones por día hábil con la receta del viral y el gancho del Desarmador, la palabra en los primeros 5 s y las tomas en palabras. Del Mar habla si la receta lo pide. Nada de calculadoras.
- **Horario:** L/Mi/V 11:07.
- **Corrida de hoy:** la tarea se disparó a las 8:46 (fuera de su horario) y hay un recordatorio para revisarla. **(inferido)** Mañana viernes a las 11:07 vuelve a correr sola: riesgo de corrida doble sobre los guiones del 9 al 15 dic, que es el error 3 del handoff.
- **Viejo en la página:** el bloque de arriba (1 dic, 6:30 p. m.) anula lo de abajo, pero todo sigue escrito:
  - «Nunca la cara del bebé».
  - Voz IA por defecto, «piano emotivo / alegre», 45 a 60 palabras y «Plan de clips» con códigos.
  - «Sin línea de contacto en el texto».
  - 24 nov: «s0 Del Mar y el bebé».
  - «FORMATOS FINALES: Del Mar no habla».
  - EXP-TR-6 sigue «EN CURSO».
  - «Aprendizajes los agrega el Analista».
- **Choque con el Estratega:** la calculadora (arriba).
- **Tarea vs. página:** la tarea es genérica y manda leer la página.

### Estilista
- **Hoy:** 1 o 2 variantes en el kit (merge a main), un video de muestra y la A/B en la página del Editor.
  - v7a: aprobada, a las 6 p. m. del 7 al 11 dic.
  - v6a: a la 1 p. m. del 3 al 9 dic.
  - Baja los clips de Drive vía GitHub Actions.
- **Horario:** vie 9:07. Más abajo la página dice «vie 9:00».
- **Viejo en la página:**
  - El control de calidad dice «cara del bebé nunca visible».
  - «Nunca cambies editar.py en main» choca con «haz merge a main».
  - No está registrado el veredicto de v5a frente a v4.
- **Tarea vs. página:** la tarea es genérica.

### Productor
- **Hoy:** parrilla semanal desde las «Tomas que pide la receta»: «reutilizar CXX», frases a cámara, PDF en Drive y bloque para WhatsApp.
- **Horario:** vie 1:07. La página dice 1:00.
- **Viejo en la página:**
  - Reglas: «subir **antes de la 1:00 p. m.**» y «nunca pidas la cara del bebé».
  - La REGLA del 30 nov toma como modelo la «GUÍA NUEVA», que otra sección archiva.
  - «CAMBIO 30 nov: sin hablar».
  - 24 nov: toma de cierre diaria, frente a «cierres solo el lunes».
  - «10 clips / 8 + 2 comodines», frente a «4 a 7».
  - El bloque de experimentos todavía describe que Del Mar publique en grupos y dice «jueves 26 nov».
- **Choque con el handoff:** el handoff dice que «el Productor manda la parrilla y el WhatsApp a Del Mar». La página dice que **Fabricio copia y envía**. No está definido quién lo manda.
- **Tarea vs. página:** la tarea es genérica y pide el enlace de la parrilla al final.

### Catalogador
- **Hoy:** registra los clips nuevos de «Videos Borrador» en el Banco de clips, con cuadros cada 0,25 s, segundos útiles desde la acción y transcripción de las frases a cámara. Baja los clips vía GitHub.
- **Horario:** L a V 3:41, 4:41 y 7:41. La página dice «cada 2 h, de 8 a 8».
- **Viejo en la página:**
  - El paso 4.1 dice `curl drive.usercontent` (anulado).
  - El paso 4.3 dice «un cuadro por segundo».
  - El paso 5 dice «**cara del bebé = No usar / Regular**».
  - **(inferido)** La transcripción usa un enlace de drive.usercontent, que el CAMBIO del 3 dic dice que no se alcanza desde la nube.
- **Tarea vs. página:** la tarea es genérica y tiene las notificaciones apagadas.

### Editor
- **Hoy:** 3 videos del siguiente día hábil con el kit, la biblioteca de música y efectos, el WhatsApp en la tarjeta final y las A/B (v5a+v6a a la 1 p. m., v7a a las 6 p. m. desde el 7 dic). Sube el mp4 y la portada a la rama `videos`.
- **Horario:** L a V 5:07. En la «Misión» todavía dice 2:07.
- **Viejo en la página:**
  - La «ORDEN 30 nov: rehacer los del 1 dic» sigue escrita.
  - Paso 3.1: curl a Drive.
  - Paso 3.3: música «piano/alegre» de Drive.
  - Los pasos 3.6 y 3.9 dicen «que no se vea la cara del bebé». Las Reglas de la misma página dicen que sí se puede.
  - «Duración máxima 17 s», frente a recetas de 12 a 25 s.
  - «Fabricio revisa los videos a las 5 p. m.». El handoff dice que no revisa.
  - EXP-TR-6 sigue «EN CURSO».
- **Tarea vs. página:** la tarea es genérica.

### Publicador (id 41320365-a4a0-8146-b9d7-cb2e3df4b01d)
- **Hoy:** programa en Metricool los 3 «Editado» de mañana (10, 1 y 6), con el WhatsApp en la primera línea y #Colombia #Bogotá. Revisa los posts en ERROR.
- **Horario:** dom a jue 9:13 p. m. La página dice 10:13.
- **Facebook, el punto más delicado:**
  - El aviso **PAUSA (3 dic)**, arriba de todo, dice que la nube sigue creando el post de Facebook en Metricool «mientras 07f espera aprobación».
  - Debajo, el CAMBIO del 3 dic dice «no crees FB en Metricool; lo sube 07f del iMac».
  - Según el handoff, la **07f quedó apagada a propósito** porque fija comentarios.
  - Hoy Facebook sale **solo gracias al aviso PAUSA**. Si alguien lo borra «porque 07f se aprobó», Facebook deja de publicarse.
  - El CAMBIO del 1 dic a las 11:10 (Facebook por Business Suite en Chrome desde el 2 dic) también sigue escrito.
- **Viejo en la página:**
  - La sección «**Primer comentario fijado**» (13 nov).
  - «**Corrida de la tarde**», que publica y **fija** comentarios con Chrome. La página de Comunidad la manda a seguir.
  - «Sonido en tendencia» (anulado, pero escrito).
  - El paso 5 dice «texto exacto de TikTok, sin agregar nada».
  - «TikTok e Instagram: termina con 👆 Enlace en mi perfil», frente a «WhatsApp en la primera línea en las 4 redes».
  - **El paso 4 usa una URL de la cuenta `@petra.plataforma.inmobi` (Petra Inmobiliaria).**
  - Dos textos distintos para el primer comentario.
- **Número en TikTok:** **(inferido)** si TikTok oculta respuestas con el número, el número en la primera línea del texto de TikTok podría tener el mismo riesgo. Nadie lo ha evaluado.
- **Tarea vs. página:** la tarea es genérica («sigue sus pasos al pie de la letra»), así que hereda todas estas capas.

### Comunidad
- **Hoy:** lee los comentarios de 3 días en las 4 redes por API, responde en público a los que tienen intención y clasifica **todos** en 💬 Comentarios. Publica el comentario de marca sin fijarlo.
- **Horario:** L a V 11:31 y 6:31. La página dice 10:04/1:04/6:04 y también 8:40/6:40.
- **Viejo o contradictorio en la página:**
  - Sección de Kernel (prueba del 1 al 4 dic) con «comentario de marca (fijado)».
  - 24 nov y 1 dic a las 11 a. m.: «comentario de marca **fijado**».
  - 18 nov: Chrome y «sigue la Corrida de la tarde del Publicador» (fijar).
  - Pasos con URLs de Chrome.
  - Reglas de oro: «solo responde Interés, lo demás a Del Mar». La nota del Estratega del 26 nov dice «nada queda para Del Mar».
  - El experimento QUIERO dice «no respondas tú en IG/FB». El 1 dic a las 11 a. m. dice «responde en público además».
- **Número en TikTok:** la nota del Estratega del 3 dic dice **sin número**, mandando al enlace del perfil, y volver a responder a los comentarios cuya respuesta quedó oculta.
- **Tarea vs. página, choque directo:**
  - La tarea dice que «mandan 12:35, 12:55 y 13:10» y fija como regla «WhatsApp 318 141 9767». No menciona la excepción de TikTok del 3 dic.
  - Tampoco pide el comentario de marca, ni «TikTok ocultas: N», ni el límite de 10.

### Difusor
- **Hoy:** comparte el video de la 1 p. m. en hasta 5 grupos de Facebook, solo como la Página Soy Petra, y pide unirse a grupos. Ante cualquier aviso de Facebook se detiene y anota «ALERTA».
- **Horario:** L a V 2:17. Corre en el iMac con Chrome y es el único agente que lo usa, como dice el handoff.
- **Página:** del 26 nov, coherente.
- **Viejo:** la regla «si al 1 dic ningún grupo aceptó → No concluyente» ya venció y no está registrado el resultado.
- **Choque entre páginas:** el Estratega y el Productor dicen que «ningún agente publica en grupos».
- **Tarea vs. página:** coinciden.

### Métricas (id 41320365-a4a0-8131-9574-f1092c0581a2)
- **Hoy:** el CAMBIO del 3 dic (arriba de todo) manda sacar todo por API: TikTok Social, Petra Social, APIs de anuncios y Render. Sin Chrome ni Metricool. Escribe «sin dato (API)» cuando falta algo. YouTube no tiene Ret. 3 s.
- **Horarios:** 7:13 (mar a vie), 9:30 p. m. (lun a jue) y lun 10:43.
- **Viejo en la página (mucho, aunque está marcado como anulado o reemplazado):**
  - Pasos diarios 2 y 3: TikTok for Business y Metricool.
  - «Orgánico (Metricool…)».
  - Lunes y jueves «propuesta de pauta» y «qué conviene pautar». Eso hoy es del Estratega.
  - Reporte semanal con «razón probable» y «cambios para el Guionista y el Editor / Aprendizajes». Choca con «solo datos».
  - «Reporte semanal lun 7:38», frente a la tarea de las 10:43.
  - «**Bitácora: Agente = Analista**» al final, frente a «Métricas».
  - «WhatsApp nuevos que recibió Del Mar hoy: ___, que llena Fabricio». Choca con «Del Mar y Fabricio solo graban» y con «conversaciones = toques del contador».
  - Menciona al «Comentarista» y «el Líder con Chrome».
- **Choque con «Agentes»:** la capa de las 11:30 todavía autoriza Metricool para analítica.
- **Tarea vs. página:** las 3 tareas coinciden con el CAMBIO del 3 dic.

### Supervisor (Claude Líder · Reporte diario)
- **No tiene página en Notion.** Vive solo en la tarea; corre todos los días a las 7:35.
- **Prompt viejo:**
  - Le pide al Publicador el «**primer comentario "Comenta QUIERO"**».
  - Trata como «agentes con Chrome» al Publicador y a Comunidad, y no los relanza los lunes antes de las 9, ni el viernes en la tarde, ni el fin de semana.
  - **Faltan el Buscador y el Estilista** en su tabla.
  - A Comunidad solo le pide «respondidos», no la clasificación.
  - No revisa «TikTok ocultas».
- **(inferido)** El prompt busca las tareas «Petra NN · …», pero cuatro no llevan el prefijo «Petra»: «00 Buscador», «03 Cazador», «02b Desarmador» y «09 Comunidad API». Puede saltárselas.

## 2. Tareas programadas encendidas

| Agente | Tarea | Horario (Bogotá) |
|---|---|---|
| Buscador | 00 | lun 9:13 |
| Cazador | 03 | L/Mi/V 9:27 |
| Desarmador | 02b | L/Mi/V 10:17 |
| Estratega | Petra 13 | lun/jue 10:23 (**apagada**) |
| Guionista | Petra 04 | L/Mi/V 11:07 |
| Estilista | Petra 03 | vie 9:07 |
| Productor | Petra 05 | vie 1:07 |
| Catalogador | Petra 01 | L a V 3:41, 4:41 y 7:41 |
| Editor | Petra 06 | L a V 5:07 |
| Publicador | Petra 07 | dom a jue 9:13 p. m. |
| Comunidad | 09 | L a V 11:31 y 6:31 |
| Difusor | Petra 14 | L a V 2:17, en el iMac |
| Métricas | Petra 08, 12 y 11 | 7:13 (mar a vie), 9:30 p. m. (lun a jue) y lun 10:43 |
| Supervisor | Líder | 7:35 todos los días |

Recordatorios de una sola vez:
- «Revisar corrida del Guionista», a las 9:07.
- «Volver a encender al Estratega», a las 10:30.

No aparece ninguna tarea 07f ni ninguna de Chrome o Kernel encendida.

**Patrón general:** las tareas de Guionista, Estilista, Productor, Catalogador, Editor y Publicador son genéricas («sigue tu página al pie de la letra»). Heredan todas las capas viejas de su página. Las de Buscador, Cazador, Desarmador, Comunidad, Estratega y Métricas dicen qué sección manda, pero **ninguna cita los cambios del 3 dic**, salvo Métricas.

## 3. Qué limpiar, en orden de prioridad

1. **Comunidad y número en TikTok:** alinear la tarea 09 con la nota del 3 dic (en TikTok, sin número). Hoy la tarea ordena lo contrario. Y quitar de la página todo lo que diga «fijado», Kernel o Chrome.
2. **Calculadora en la decisión del Estratega (jue 10, 6 p. m.):** corregirla antes del viernes, cuando corran el Guionista y el Productor. Además, agregar a la página del Estratega «nada de calculadoras ni sumas».
3. **Facebook del Publicador:** reescribir arriba una sola regla clara. Mientras no exista otra vía, Facebook va por Metricool. Quitar la dependencia de la 07f, el aviso PAUSA ambiguo, el CAMBIO del 1 dic a las 11:10, «Primer comentario fijado», «Corrida de la tarde», el sonido en tendencia y **la URL de `@petra.plataforma.inmobi`**.
4. **Prompt del Supervisor:**
   - Quitar «primer comentario» y la excepción de Chrome (salvo el Difusor).
   - Agregar al Buscador y al Estilista.
   - Agregar a Comunidad la clasificación y «TikTok ocultas».
   - Buscar las tareas por nombre del agente y no por el prefijo «Petra».
5. **«Marca y reglas»:** agregar arriba un bloque «Vigente 3 dic» que anule:
   - el comentario fijado;
   - el audio en tendencia;
   - «no mostrar la cara del bebé»;
   - la voz IA fuera de la 1 p. m.;
   - «texto exacto sin contacto».

   Y que diga «métricas solo por API de cada red».
6. **«Agentes»:**
   - Marcar como anuladas las capas de Kernel y Chrome del 1 dic (11:15 a 11:55), incluida la de «Metricool para analítica».
   - Reemplazar la tabla de horarios por la de las tareas reales.
   - Dejar la sección de Chrome solo para el Difusor.
7. **Guionista, Productor y Editor:** que lleguen al mismo tiempo que el Guionista y el Productor del viernes:
   - Productor: «antes de la 1:00» → **4:00**, y quitar «nunca la cara del bebé».
   - Editor: quitar «no se vea la cara del bebé» del control de calidad, la «ORDEN rehacer 1 dic», las 2:07, «Fabricio revisa» y el EXP-TR-6 viejo.
   - Guionista: quitar «nunca la cara del bebé», la voz IA por defecto, el «Plan de clips» con códigos y «Del Mar no habla».
   - Definir quién le manda la parrilla a Del Mar.
8. **Métricas:**
   - Quitar las secciones anuladas de Chrome y Metricool, la propuesta de pauta y los aprendizajes.
   - Cambiar «Agente = Analista» y «7:38».
   - Resolver la línea «WhatsApp que llena Fabricio».
9. **Orden de los lunes:** el Estratega (10:23) corre antes del reporte semanal (10:43). Mover el reporte antes, o decirle al Estratega que use el reporte anterior.
10. **Riesgo de corrida doble del Guionista mañana a las 11:07**, después de la corrida adelantada de hoy. Decidir si se salta la de mañana.
11. **Cazador y Desarmador:**
    - Una sola definición de viral.
    - Aclarar si `ver_video` sirve para YouTube.
    - Quitar Chrome, tubetext, `discovery_video_list`, el «audio en tendencia» y «sin la cara del bebé».
12. **Buscador, Catalogador y Estilista:**
    - Quitar los pasos con Chrome del Buscador.
    - Catalogador: cuadros cada 1 s → 0,25 s, quitar «cara del bebé = No usar», el horario de «cada 2 h» y el curl a Drive (también en la transcripción).
    - Estilista: quitar «nunca editar.py en main» y registrar el veredicto de v5a.
13. **Estratega:**
    - Quitar «Agente = Analista», «11:23», «máximo 2» y «Del Mar no habla».
    - Quitar «ningún agente publica en grupos», que choca con el Difusor.
14. **Página «Líder» (9 nov):** archivarla o marcarla como histórica. Crear la página del Supervisor.
