// Límites del bot de Telegram compartidos por dominio, aplicación e infraestructura.
export const BOT_HISTORY_LIMIT = 8; // mensajes recientes que se reenvían como contexto
export const BOT_HISTORY_TTL_SEC = 86400; // la memoria caduca a las 24 h del último mensaje
export const BOT_AI_DAILY_LIMIT = 300; // consultas a Groq al día en Telegram
