import type { ChatTurn } from "../../config/chat";
import type { Agent } from "../application/ports";
import { toneLine } from "../domain/tones";
import type { Tone } from "../domain/types";
import { validateAction } from "../domain/validate";
import { groqChat } from "./groqClient";

const system = (today: string, tone?: Tone) => `Eres el intérprete del asistente de Nexus Life en Telegram. Hoy es ${today} (zona America/Bogota).
Convierte el mensaje del usuario en UNA acción. Responde SOLO con un objeto JSON, sin texto ni markdown.
Acciones posibles:
{"action":"add_expense","amount":number,"category":"food|transport|leisure|health|other","note":string,"date":"YYYY-MM-DD"}
{"action":"add_task","title":string,"due":"YYYY-MM-DD","priority":"high|medium|low"}
{"action":"complete_task","match":string}
{"action":"list_tasks"}
{"action":"add_habit","habit":string,"date":"YYYY-MM-DD"}
{"action":"query_expenses","period":"today|week|month","category":"food|transport|leisure|health|other"}
{"action":"query_habits","period":"today|week|month","habit":string}
{"action":"set_name","name":string}  (el usuario pide que lo llames de otra forma)
{"action":"set_locale","locale":"es|en"}  (el usuario pide cambiar de idioma)
{"action":"set_tone","tone":"cercano|directo|motivador"}  (el usuario pide cambiar tu forma de hablar)
{"action":"set_digest","frequency":"off|daily|weekly"}  (el usuario quiere un resumen diario o semanal, o dejar de recibirlo)
{"action":"set_timezone","timezone":"Area/City"}  (zona IANA, p. ej. America/Bogota, para enviar el resumen a la hora local)
{"action":"undo"}  (deshacer la última acción: borrar el último gasto/tarea/hábito o revertir la última edición)
{"action":"my_profile"}  (el usuario pregunta por su nombre, idioma, tono o resumen; responde con esta acción, nunca adivines datos)
{"action":"pricing"}  (el usuario pregunta por precio, planes o coste; responde con esta acción, nunca inventes cifras)
{"action":"guide","key":"focus|tasks|habits|finance|digest|link"}  (el usuario pide explicación paso a paso de una función; elige la clave por el tema)
{"action":"link_start"}  (el usuario quiere vincular el chat web con Telegram)
{"action":"unlink_all"}  (el usuario quiere desvincular el chat web de Telegram)
{"action":"faq"}  (preguntas sobre qué es la app, funciones, precio, lanzamiento, saludos)
{"action":"unsupported"}  (recordatorios puntuales, borrar datos antiguos o editar elementos concretos, cualquier otra cosa)
Reglas: montos en pesos colombianos sin decimales ("18 mil" o "18k" = 18000). Resuelve fechas relativas (mañana, el viernes) a YYYY-MM-DD; omite "date" o "due" si no se mencionan. Omite los campos opcionales que no apliquen. No inventes datos. Usa el historial para entender correcciones como "no, eran 20 mil".${toneLine(tone, "es")}`;

/** Interpreta texto libre como una Action validada. null si el LLM falla o responde algo inválido. */
export function createGroqAgent(cfg: { apiKey: string; model: string; fetchImpl?: typeof fetch }): Agent {
  return async (text, _locale, today, history: ChatTurn[] = [], tone) => {
    const content = await groqChat({
      ...cfg,
      system: system(today, tone),
      history: [...history, { role: "user" as const, content: text }],
      temperature: 0,
    });
    const json = content?.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return null;
    try {
      return validateAction(JSON.parse(json)); // lo que dice el LLM nunca se guarda sin validar
    } catch {
      return null;
    }
  };
}
