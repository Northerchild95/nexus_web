# Nexus Landing

Landing con vuelo de cámara por scroll, bilingüe (es/en), SSR/estática por idioma.

    cp .env.example .env.local
    npm install
    npm run dev        # http://localhost:3000 → redirige a /es
    npm run typecheck && npm run lint && npm run build

## Arquitectura
- `src/i18n/`: routing (es por defecto, prefijo `/es` `/en`), request config, navegación tipada. `src/middleware.ts` resuelve el idioma.
- `src/messages/*.json`: todos los textos. Las claves están tipadas (`src/types/next-intl.d.ts`, basado en es.json).
- `src/app/[locale]/`: layout (metadata, hreflang, `lang`), page estática (`generateStaticParams` + `setRequestLocale`). `sitemap.ts` y `robots.ts` en `src/app/`.
- `src/components/sections|scenes|ui`: Server Components (traducen en el servidor).
- `src/components/world/`: `WorldSection` (servidor) traduce y pasa props a `World` (isla de cliente con GSAP).
- `src/hooks/`: `useMediaQuery`, `useReducedMotion`, `useIsClient`, `useSmoothScroll`, `useWorldTimeline`.
- `src/config/scenes.ts`: posiciones/colores de escenas; los textos viven en los mensajes.

## Añadir un idioma
1. Agregar el código en `src/i18n/routing.ts`. 2. Crear `src/messages/<código>.json` con las mismas claves. 3. Añadirlo a `LocaleSwitcher` en ambos JSON.

## Añadir una escena
Entrada en `SCENES`, componente `XxxUi` en `components/scenes`, mapearlo en `WorldSection`, y textos en `Scenes.<id>` de cada JSON.

## Demo en vídeo

La sección `Demo` (`src/components/sections/Demo.tsx`) muestra una grabación de la web real, una por idioma, con rótulos quemados. El vídeo es mudo (sin pista de audio) y la transcripción está en un `<details>`. Usa `preload="none"`, póster WebP y controles nativos: no hay autoplay y no se descargan datos hasta que la persona pulsa play.

    npm run build
    npm run demo:record                 # es + en
    npm run demo:record -- --locale es  # solo uno (o --locale en)

- `scripts/record-demo.mjs` levanta `next start` en el puerto 3311 (o usa `--url` si ya hay un servidor), recorre `/es` y `/en` con el mismo guion y graba con Playwright. La respuesta del chat se intercepta en `/api/chat`, así que la grabación no gasta IA ni necesita claves.
- Salidas en `public/demo/`: `nexus-demo-<idioma>.mp4` (H.264), `.webm` (VP9) y `-poster.webp`. El `<video>` ofrece WebM primero y MP4 como respaldo.
- `--keep-raw` conserva los `.webm` originales en `public/demo/.raw/` (ignorado por git). Necesita el Chromium de Playwright y `ffmpeg-static`.
- Los rótulos y la tarjeta final salen de `Demo.captions` y `Demo.endTagline` en `src/messages/*.json`. Vuelve a grabar después de cambiar textos, estilos o el orden de las secciones.

## Tema claro/oscuro
- `next-themes` pone la clase `dark` en `<html>` (sistema por defecto + botón en el Header).
- Los colores son variables CSS (`src/app/globals.css`, bloques `:root` y `.dark`) leídas por `tailwind.config.ts`. Para cambiar la paleta oscura, edita solo `.dark`.
- Usa `bg-card` (no `bg-white`) y los tokens `ink`, `muted`, `surface*`; evita colores hex fijos.

## Bot de Telegram (gratis)
Flujo: comandos → FAQ por palabras clave (`src/bot/domain/knowledge.ts`) → LLM gratuito (Groq) → mensaje por defecto.
1. En Telegram, habla con **@BotFather** → `/newbot` → copia el token.
2. `cp .env.example .env.local` y rellena `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (cualquier texto aleatorio con letras/números/_/-), `GROQ_API_KEY` y `NEXT_PUBLIC_TELEGRAM_BOT` (usuario del bot sin @).
3. Publica la web (p. ej. Vercel) con esas variables en el panel de entorno. Telegram exige una URL HTTPS pública.
4. Registra el webhook: `npm run bot:webhook -- https://tu-dominio.com`
5. Escríbele al bot. Para probar en local necesitas un túnel HTTPS (cloudflared o ngrok) y usar esa URL en el paso 4.
Los secretos nunca van en código ni en variables `NEXT_PUBLIC_*` (salvo el usuario público del bot).

## Bot personal (gastos, tareas, hábitos)
Para chats autorizados (`TELEGRAM_ALLOWED_CHAT_IDS`) y con Upstash configurado:
- Comandos fijos, sin IA: `gasto 18000 almuerzo`, `tarea pagar internet`, `hecho internet`, `habito ejercicio`, `mis tareas`, `mis gastos`, `/exportar`.
- Texto libre (requiere `GROQ_API_KEY`): "gasté 18 mil en almuerzo", "recuérdame..." (no soportado aún), "¿cuánto llevo en comida este mes?".
- El LLM solo devuelve una acción JSON; `src/bot/domain/validate.ts` la valida antes de guardar. Los datos viven en Redis bajo `nexus:user:<chatId>`.
- Perfil: el mismo registro guarda `profile` (nombre, idioma, tono, resumen y zona; `src/bot/domain/types.ts`). El nombre se toma de Telegram la primera vez y se cambia con `llámame X`; el idioma también se entiende en lenguaje natural (`habla en español`, `speak English`, `cambia a inglés`) y queda guardado, igual que el tono (`habla más cercano`, `sé más directo`). `¿recuerdas mi nombre?` responde leyendo el perfil. El idioma ambiguo por defecto es español, como la web. Solo se guarda para chats autorizados.
- Las confirmaciones incluyen contexto real del usuario (gastos del mes, tareas pendientes, veces que registró un hábito) y el menú muestra contadores. No gastan IA ni añaden latencia.
- Memoria conversacional: en chats autorizados se guardan los últimos 8 mensajes en `nexus:chat:<chatId>` con TTL de 24 h (`src/config/bot.ts`). Se escribe aunque la acción no cambie datos y `/nuevo` la borra. El agente y la FAQ con IA reciben ese historial, por lo que entiende correcciones como «no, eran 20 mil».
- Guías paso a paso: las respuestas cortas de la FAQ terminan con una pista («Para ver los pasos, dime «cómo funciona el modo foco»»). Las guías completas viven en `src/bot/domain/guides.ts` (foco, tareas, hábitos, gastos y resumen), se piden en lenguaje natural (`cómo creo tareas`, `más sobre gastos`, `detalles de hábitos`, `guía de tareas`, `explica el resumen`) y también las puede pedir el LLM como acción validada. Son deterministas: no gastan IA.
- Correcciones y tono: `/deshacer` revierte la última acción (pila inversa acotada en `UserData.undo`). `tono cercano|directo|motivador` cambia el estilo de las respuestas de IA (`src/bot/domain/tones.ts`).
- Presupuesto: las respuestas de IA de Telegram comparten 300 consultas al día (`bot:ai:` en Upstash); al agotarse cae a la FAQ. La web tiene su propio cupo.
- Resúmenes proactivos: en un chat autorizado, `resumen diario` o `resumen semanal` los activa y `resumen off` los desactiva. La zona se ajusta con `zona America/Bogota` (cualquier zona IANA). `vercel.json` llama a `/api/cron/digest` a las 13:00 UTC (08:00 Colombia); la ruta exige `Authorization: Bearer $CRON_SECRET`. El texto es determinista (sin IA), usa el idioma del perfil, destaca las tareas que vencen hoy y se salta perfiles sin datos. Una marca `SET ... NX EX 3600` evita duplicados si el cron se ejecuta dos veces; si Telegram falla, se libera para reintentar. El plan Hobby de Vercel permite 1 cron al día. Para probarlo: `curl -H "Authorization: Bearer $CRON_SECRET" https://TU-DOMINIO/api/cron/digest`.
- Exportar gastos: `/exportar` (o `/export`, «exportar gastos en pdf») envía los gastos del mes en CSV para Excel (BOM UTF-8, separador `;`, importes enteros sin separadores y notas neutralizadas contra fórmulas) y PDF generado sin dependencias (`src/bot/domain/exportExpenses.ts`). `/exportar csv` y `/exportar pdf` piden solo uno; si no hay gastos del mes no se adjunta nada.
- Todavía no hay recordatorios puntuales (necesitan tareas programadas) ni conexión con la app móvil.

## Vínculo web ↔ Telegram

En el chat de Telegram, `/vincular` entrega un código de 6 dígitos (caduca en 10 min, un solo uso, guardado en `nexus:link:<code>`). En la web, el botón **Vincular** del chat lo canjea en `POST /api/chat/link`: se crea una cookie `HttpOnly` con un id de visitante y se guarda `nexus:visitor:<id> → chatId` (con índice inverso `nexus:chatlinks:<chatId>`). `DELETE /api/chat/link` y `/desvincular` rompen el vínculo.

**Alcance deliberado:** el chat web solo recibe nombre, idioma y tono del perfil para personalizar las respuestas de IA. **Nunca** lee gastos, tareas ni hábitos. Sin vínculo, el chat web sigue siendo anónimo. La relación se documenta también en la sección de Privacidad (es/en).

## Precio (fuente única)

Toda la información de precios vive en `src/config/pricing.ts`. Hay **tres planes de ejemplo** (Gratis/Free, Pro y Life) con precios en COP, creados solo para aprender el flujo. El bot (`/precio`, «¿cuánto cuesta?» y el botón "Precio"), la FAQ y la sección `Pricing` de la landing (`src/components/sections/Pricing.tsx`, con los tres planes y `highlight` para destacar Pro) leen la misma configuración a través de `src/lib/pricing.ts`, así que nunca se contradicen. La maqueta de chat del bot también usa `pricingSummary()` en lugar de un texto fijo. Para cambiarlos: edita `price`, `period`, `features` y `currency` en ese archivo y redespliega; no hay que tocar ni los mensajes ni el bot. Si todos los planes vuelven a tener `price: null`, se muestra automáticamente el texto pendiente de `PRICING.pending`.

## Arquitectura y pruebas
Capas del bot (`src/bot/`), con dependencias que apuntan hacia adentro:
- `domain/`: reglas puras, sin red ni variables de entorno (tipos, comandos, validación, acciones, FAQ, idioma, fechas, base de conocimiento).
- `application/`: casos de uso (`reply.ts`) y puertos (`ports.ts`: `UserStore`, `Agent`, `Answerer`, `Deps`). Recibe sus dependencias por parámetro.
- `infrastructure/`: adaptadores reales (Upstash, Groq, Telegram) y `composition.ts`, el único lugar que lee `process.env`.
- `src/app/api/telegram/route.ts`: capa delgada que valida el secreto y delega.

Landing: textos en `src/messages`, datos visuales en `src/config`, constructores SEO puros en `src/lib/seo`, secciones en `src/components/sections`, hooks en `src/hooks`.

Pruebas (Node test runner + tsx, sin dependencias extra):

    npm test

- Cada módulo de dominio tiene su `*.test.ts` al lado.
- `reply.test.ts` prueba el caso de uso con almacén, agente y Groq falsos (reintentos, autorización, caídas).
- `infrastructure.test.ts` prueba los adaptadores con `fetch` falso.
- `messages.test.ts` falla si es/en no tienen las mismas claves.
- CI (`.github/workflows/ci.yml`): typecheck, lint, tests y build en cada push.

Depurar: los logs son una línea JSON `{"level","scope","msg"}`. En Vercel filtra por `"scope":"bot"`, `"groq"`, `"telegram"` o `"webhook"`.

## SEO y PWA
- Metadatos por idioma, `hreflang`, `viewport` con `themeColor` claro/oscuro, Open Graph (`opengraph-image.tsx`) y Twitter card.
- JSON-LD `WebSite` y `FAQPage` (generado desde los mismos textos de la FAQ).
- `sitemap.ts`, `robots.ts` (bloquea solo `/api/`), `manifest.ts` e `icon.tsx`. Es un manifiesto básico: permite añadir a pantalla de inicio, pero no hay service worker ni modo offline.

## Secciones y contacto
- Orden de la página: Hero → recorrido (World) → Demo → Cómo funciona → Funciones → Quiénes somos → Tecnología → Hitos → Opiniones → FAQ → Privacidad → Bot → Contacto (opcional).
- `src/config/sections.ts` es la fuente única de las anclas: el Header y el Footer se generan desde ahí. Un test falla si una sección no tiene etiqueta en `Nav` (es/en).
- Contacto opcional: define `NEXT_PUBLIC_CONTACT_EMAIL` y/o `NEXT_PUBLIC_GITHUB_URL`. `lib/contact.ts` valida los datos y descarta lo inválido. La sección Contacto solo aparece con 2 o más canales (Telegram cuenta); el Footer muestra los que existan.
- Textos de Tecnología y Privacidad: describen el estado real del proyecto. Revísalos si cambia (por ejemplo, cuando la app tenga política de privacidad o añadas analíticas).

## Chat embebido (asistente conversacional)
- Botón flotante → `ChatWidget` (cliente) → `POST /api/chat` con el historial reciente → `handleChat` (`application/chat.ts`).
- **Conversa con memoria corta:** el navegador envía los últimos 8 mensajes en cada petición; el servidor no guarda nada. "Nueva conversación" reinicia el hilo.
- Los botones sugeridos usan respuestas fijas (no gastan IA). El resto va a `createGroqConverser` (Groq). Si la IA falla o se agota el cupo diario, cae a la FAQ y luego a un texto por defecto.
- El modelo solo conoce los datos de `domain/knowledge.ts` sobre la app y se le indica que no invente fechas, precios ni funciones. Puede dar consejos generales de organización, hábitos y finanzas.
- Solo es público: no recibe el almacén de datos, así que no puede leer ni escribir datos personales.
- Protecciones: verificación de origen, tope de tamaño, 300 caracteres por mensaje, 20 mensajes por visitante cada 10 min y 600 respuestas de IA al día en total (ajusta en `createChatDeps`). Con Upstash los contadores se comparten entre instancias; sin él, o si falla, se usa memoria.
- Sin `GROQ_API_KEY` el chat sigue funcionando solo con la FAQ.
- Voz: dictado con la Web Speech API (`SpeechRecognition`) y lectura de respuestas con `speechSynthesis` (`src/lib/chatVoice.ts`). El dictado pide consentimiento una vez (`localStorage`, clave `nexus-chat-voice-consent`) porque el navegador puede enviar el audio a servidores externos; lo dictado solo rellena el borrador y nunca se envía solo. La lectura se detiene al cerrar, reiniciar o enviar. Antes de dictar se pide el micrófono con `getUserMedia` para que el navegador muestre su diálogo nativo de permiso; si está bloqueado, no hay contexto seguro (hace falta HTTPS o localhost) o falla, el chat muestra una tarjeta de alerta con reintento/cierre. `next.config.mjs` envía `Permissions-Policy: microphone=(self)` (cámara y geolocalización siguen bloqueadas) para permitir el micrófono solo al propio sitio.
- Feedback anónimo: 👍/👎 en cada respuesta llama a `POST /api/chat/feedback` (origen propio, cuerpo ≤ 256 bytes, 40 votos por visitante cada 10 min). Sin Upstash solo se registra en el log; con Upstash incrementa contadores agregados `nexus:feedback:<up|down>` y `nexus:feedback:<up|down>:<YYYY-MM-DD>` (caducidad 90 días), sin guardar texto ni IP.

## FAQ animada
La duración y la curva están en `src/config/ui.ts` (`FAQ_ANIMATION_MS`, `FAQ_EASING`). Respeta `prefers-reduced-motion`.

## Suscripción por correo (doble opt-in)
Flujo: formulario → `POST /api/subscribe` → guarda `pending` en Upstash y envía un correo de confirmación → la persona hace clic en `/api/subscribe/confirm?token=…` → `confirmed` → redirige a `/{locale}/newsletter/confirmed`. Cada correo incluye enlace de baja (`/api/subscribe/unsubscribe`) y cabecera `List-Unsubscribe`.
- Código en `src/newsletter/` con las mismas capas: `domain/` (validación de correo, plantillas), `application/` (`subscribe`, `confirmSubscription`, `unsubscribe` + puertos), `infrastructure/` (Upstash, Brevo/Resend, composición). Lo común (Upstash, limitadores) está en `src/shared/`.
- Se activa solo si existen `UPSTASH_REDIS_REST_*`, `EMAIL_FROM` y `BREVO_API_KEY` o `RESEND_API_KEY`; si falta algo, la sección, el botón del header y el aviso de privacidad no aparecen. Requiere redeploy al cambiar variables.
- Protecciones: verificación de origen, campo trampa (honeypot), 5 intentos por visitante por hora, tope de 80 correos al día, enfriamiento de 10 min para reenviar al mismo correo, y la respuesta no revela si un correo ya estaba suscrito. El enlace de confirmación vale 7 días.
- Los enlaces del correo usan el origen real de la petición, no una variable de entorno.
- Lista de confirmados: en Upstash, `SMEMBERS nexus:subs:confirmed`. Cada persona: `GET nexus:sub:<correo>`.
- Cambiar de proveedor: solo define la otra key; el resto no cambia (`infrastructure/mailer.ts`).

## Enviar una campaña (aviso de lanzamiento)
Script: `scripts/newsletter-send.ts` (capa delgada). La lógica vive en `src/newsletter/application/broadcast.ts` (`planBroadcast`, `runBroadcast`) y se prueba con piezas falsas.

    npm run newsletter:send -- --campaign launch --site https://TU-DOMINIO                       # 1) simulación (no envía)
    npm run newsletter:send -- --campaign launch --site https://TU-DOMINIO --test tu@correo.com  # 2) un correo de prueba a ti
    npm run newsletter:send -- --campaign launch --site https://TU-DOMINIO --send               # 3) envío real

- Campañas y textos: `src/newsletter/domain/campaigns.ts` (`launch`, `update`; es/en). Edita el texto antes de enviar.
- Opciones: `--cta URL` (a dónde lleva el botón; por defecto el sitio, p. ej. el enlace de la tienda), `--limit N` (máx. por ejecución, defecto 100), `--locale en` (solo para `--test`).
- Seguridad: simulación por defecto; `--send` pide escribir `ENVIAR N`; solo envía a `confirmed`; cada correo lleva el enlace de baja de esa persona y la cabecera `List-Unsubscribe`.
- No duplica: guarda a quién ya le llegó cada campaña (`nexus:campaign:<id>:sent` en Upstash). Si hay más confirmados que `--limit`, vuelve a ejecutar y continúa con los pendientes.
- Pausa 300 ms entre envíos y se detiene tras 3 fallos seguidos (key inválida, límite diario, caída del proveedor).
- Límite: el plan gratuito de tu proveedor tiene un tope diario que comparte con los correos de confirmación. Revísalo antes de enviar a muchas personas.
- Nota: si el proceso muere justo después de enviar y antes de registrar, esa persona podría recibir el correo dos veces (se prefiere eso a que alguien se quede sin recibirlo).
