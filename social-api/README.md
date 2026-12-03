# petra-social-api

Servidor MCP remoto de Soy Petra para comentarios y métricas por APIs oficiales (sin navegador).

- YouTube: listar/responder/publicar comentarios, videos recientes, YouTube Analytics, retención (`youtube_retencion`: curva + valores en 2 s, 3 s y 6 s) y fuentes de tráfico (`youtube_fuentes_trafico`).
- Facebook (Página) e Instagram (cuenta profesional): publicaciones recientes, listar/responder/publicar comentarios.

## Variables de entorno (Render)
- `BASE_URL` — URL pública del servicio (ej. https://petra-social-api.onrender.com)
- `MCP_SECRET` — secreto del endpoint `/mcp/<MCP_SECRET>` (es la URL del conector en Claude)
- `SETUP_KEY` — clave para abrir `/oauth/google/start?key=...` y `/oauth/meta/start?key=...`
- `DATABASE_URL` — Postgres donde se guardan los tokens (tabla `soy_petra_social_tokens`)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — cliente OAuth de Google Cloud (YouTube Data API v3 + YouTube Analytics API)
- `META_APP_ID`, `META_APP_SECRET` — app de Meta con Facebook Login; `META_PAGE_ID` opcional (ID de la Página de Soy Petra)

Redirect URIs a registrar:
- Google: `${BASE_URL}/oauth/google/callback`
- Meta: `${BASE_URL}/oauth/meta/callback`
