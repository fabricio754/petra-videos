# petra-social-api

Servidor MCP remoto de Soy Petra para comentarios y métricas por APIs oficiales (sin navegador).

- YouTube: listar/responder/publicar comentarios, videos recientes, YouTube Analytics, retención (`youtube_retencion`: curva + valores en 2 s, 3 s y 6 s) y fuentes de tráfico (`youtube_fuentes_trafico`).
- Facebook (Página) e Instagram (cuenta profesional): publicaciones recientes, listar/responder/publicar comentarios.

## Variables de entorno (Render)
- `BASE_URL` — URL pública del servicio (ej. https://petra-social-api.onrender.com)
- `MCP_SECRET` — secreto del endpoint `/mcp/<MCP_SECRET>` (es la URL del conector en Claude)
- `SETUP_KEY` — clave para abrir `/oauth/google/start?key=...` y `/oauth/meta/start?key=...`
- `BRAZO_TOKEN` — clave del disparo por API del «Brazo del Constructor» (cuenta Ultra). La usa la herramienta `disparar_brazo` (solo Soy Petra). Opcional: `BRAZO_FIRE_URL` si cambia la tarea.
- `KAPSO_REGISTRADOR_SECRET`, `REGISTRADOR_TOKEN`, `REGISTRADOR_FIRE_URL` — despertador del «SP · Registrador». Kapso manda una copia firmada de cada mensaje del número de Petra a `POST /kapso/registrador`; si es de Del Mar (`REGISTRADOR_NUMEROS`, por defecto sus dos números), se espera 3 min sin mensajes nuevos de ella (`REGISTRADOR_ESPERA_MS`) y se dispara la tarea de Ultra una vez. No se guarda nada del mensaje. Estado en `GET /` → `registrador`.
- `REGISTRADOR_DESPERTAR_TOKEN` — clave que manda el panel (petra-panel-prod) en `POST /registrador/despertar` (`Authorization: Bearer …`) cuando una agente termina de subir un archivo. Cuerpo: `{origen, bandeja_id, agente_nombre, conjunto, tipo, archivos}`. Usa la misma espera que Kapso (muchos archivos seguidos = un solo disparo) y el mismo `/fire`. Responde 202 enseguida; 401 si la clave no coincide o falta.
- `DATABASE_URL` — Postgres donde se guardan los tokens (tabla `soy_petra_social_tokens`)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — cliente OAuth de Google Cloud (YouTube Data API v3 + YouTube Analytics API)
- `META_APP_ID`, `META_APP_SECRET` — app de Meta con Facebook Login; `META_PAGE_ID` opcional (ID de la Página de Soy Petra)

### Google Ads (solo YouTube)
- Acceso: en Google Cloud, habilitar «Google Ads API» y pedir nivel Explorer en Google Ads API › Overview. Ya no hace falta token de desarrollador (`GOOGLE_ADS_DEVELOPER_TOKEN` es opcional y Google lo ignora).
- `GOOGLE_ADS_LOGIN_CUSTOMER_ID` — id de la cuenta administradora (MCC) INM, 1187727384
- `GADS_CUSTOMER_ID_INM` — cuenta de Petra Inmobiliaria (por defecto 6828928298); `GADS_CUSTOMER_ID` para Soy Petra
- `GADS_TOPE_DIARIO_COP` — tope de seguridad por campaña y día (por defecto 50000)
- `GADS_API_VERSION` — por defecto `v26`
- Autorizar una vez: `/oauth/gads/start?key=SETUP_KEY&marca=inm` (permiso `adwords`, token `inm:gads`)
- En el código: todo se crea PAUSADO; activar exige la orden de Fabricio con «activar»; ningún presupuesto pasa el tope.

Redirect URIs a registrar:
- Google: `${BASE_URL}/oauth/google/callback`
- Meta: `${BASE_URL}/oauth/meta/callback`
- Google Ads: `${BASE_URL}/oauth/gads/callback`
