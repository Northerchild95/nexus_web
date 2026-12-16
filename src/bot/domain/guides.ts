import { norm } from "./faq";
import type { BotLocale } from "./knowledge";
import { GUIDE_KEYS, type GuideKey } from "./types";

export type Guide = {
  prompt: Record<BotLocale, string>; // frase que el usuario puede copiar para pedir la guía
  keywords: string[];
  body: Record<BotLocale, string>;
};

/** Explicaciones paso a paso. Deterministas: no gastan IA y no inventan funciones. */
export const GUIDES: Record<GuideKey, Guide> = {
  focus: {
    prompt: { es: "cómo funciona el modo foco", en: "how does focus mode work" },
    keywords: ["foco", "modo foco", "temporizador", "pomodoro", "concentrar", "concentración", "sesión"],
    body: {
      es: [
        "El modo foco está pensado para trabajar en una sola cosa sin interrupciones:",
        "",
        "1. Eliges una tarea importante de tu agenda del día.",
        "2. Activas el temporizador y trabajas hasta que suene; no cambies de tarea a mitad.",
        "3. Al pausar o al terminar suena una señal para que sepas que la sesión acabó.",
        "4. Al volver, retomas la agenda con lo que quedó pendiente.",
        "",
        "En este bot ya puedes preparar esa tarea con «tarea preparar informe». El temporizador y los sonidos llegarán con la app móvil.",
      ].join("\n"),
      en: [
        "Focus mode is meant for working on one thing without interruptions:",
        "",
        "1. Pick one important task from your daily agenda.",
        "2. Start the timer and work until it rings; don't switch tasks halfway through.",
        "3. Pausing or finishing plays a sound so you know the session ended.",
        "4. When you come back, your agenda still shows what's left.",
        "",
        "In this bot you can already create that task with \"task draft report\". The timer and sounds will arrive with the mobile app.",
      ].join("\n"),
    },
  },
  tasks: {
    prompt: { es: "cómo creo tareas", en: "how do I create tasks" },
    keywords: ["tarea", "tareas", "pendiente", "crear tarea", "agenda", "prioridad", "todo"],
    body: {
      es: [
        "Las tareas tienen título, prioridad (alta, media o baja) y fecha límite:",
        "",
        "1. Créala con «tarea pagar internet». Si no dices prioridad, le pongo media.",
        "2. Con la IA activa entiendo «la tarea de pagar internet el viernes» y le doy fecha.",
        "3. Con «mis tareas» ves lo pendiente: título, fecha y prioridad.",
        "4. Al terminar, escribe «hecho internet» y la marco como completada.",
        "5. Si te equivocaste, «deshacer» revierte la última acción.",
        "",
        "En la app, esas tareas son las que arman tu agenda del día.",
      ].join("\n"),
      en: [
        "Tasks have a title, priority (high, medium or low) and a due date:",
        "",
        "1. Create one with \"task pay internet\". If you don't set a priority, I use medium.",
        "2. With AI enabled I also understand \"add task pay internet on Friday\" and set the date.",
        "3. Type \"my tasks\" to see what's pending: title, date and priority.",
        "4. When you finish, type \"done internet\" and I mark it complete.",
        "5. Made a mistake? \"undo\" reverts the last action.",
        "",
        "In the app, these tasks build your daily agenda.",
      ].join("\n"),
    },
  },
  habits: {
    prompt: { es: "cómo funcionan los hábitos", en: "how do habits work" },
    keywords: ["habito", "habitos", "hábito", "hábitos", "racha", "rutina", "diario", "semanal"],
    body: {
      es: [
        "Los hábitos se registran por día y muestran tu racha:",
        "",
        "1. Anota el primero con «habito ejercicio». Queda guardado con la fecha de hoy.",
        "2. Repite «habito ejercicio» cada día que lo cumplas: así llevo el conteo.",
        "3. Con «resumen diario» recibes cada mañana cuántas veces lo hiciste en los últimos 7 días.",
        "4. Si te equivocaste al anotarlo, «deshacer» borra el último registro.",
        "",
        "En la app los hábitos pueden ser diarios, semanales o mensuales, y ves tu racha actual.",
      ].join("\n"),
      en: [
        "Habits are logged by day and show your streak:",
        "",
        "1. Log the first one with \"habit exercise\". It's saved with today's date.",
        "2. Repeat \"habit exercise\" every day you do it: that's how I keep the count.",
        "3. With \"digest daily\" you get a morning message with your last 7 days.",
        "4. If you logged it by mistake, \"undo\" removes the last entry.",
        "",
        "In the app, habits can be daily, weekly or monthly, and you see your current streak.",
      ].join("\n"),
    },
  },
  finance: {
    prompt: { es: "cómo registro gastos", en: "how do I log expenses" },
    keywords: ["gasto", "gastos", "finanza", "finanzas", "dinero", "presupuesto", "categoría", "categoria"],
    body: {
      es: [
        "El control de gastos funciona por categorías:",
        "",
        "1. Registra con «gasto 18000 almuerzo». Yo infiero la categoría (comida, transporte, ocio, salud u otros) y te la confirmo.",
        "2. Puedes escribir «18 mil», «18k» o «5.500»; los montos son en pesos colombianos.",
        "3. Con «mis gastos» ves el total del mes y el desglose por categoría.",
        "4. «deshacer» elimina el último gasto si te equivocaste.",
        "5. Con «/exportar» te envío los gastos del mes en CSV (para Excel) y PDF; también «/exportar csv» o «/exportar pdf».",
        "",
        "En la app verás además gráficas y tendencias para saber en qué se va tu dinero.",
      ].join("\n"),
      en: [
        "Expense tracking works by category:",
        "",
        "1. Log one with \"spent 18000 on lunch\". I infer the category (food, transport, leisure, health or other) and confirm it.",
        "2. You can write \"18k\", \"18 thousand\" or \"5,500\"; amounts are in Colombian pesos.",
        "3. \"my expenses\" shows this month's total and a breakdown by category.",
        "4. \"undo\" removes the last expense if you made a mistake.",
        "5. \"/export\" sends you this month's expenses as CSV (for Excel) and PDF; you can also use \"/export csv\" or \"/export pdf\".",
        "",
        "In the app you'll also get charts and trends to see where your money goes.",
      ].join("\n"),
    },
  },
  digest: {
    prompt: { es: "cómo funciona el resumen", en: "how does the digest work" },
    keywords: ["resumen", "digest", "recordatorio", "aviso", "semanal", "diario", "proactivo"],
    body: {
      es: [
        "El resumen es un mensaje que te envío yo, sin que me escribas primero:",
        "",
        "1. Actívalo con «resumen diario» (todos los días) o «resumen semanal» (solo los lunes).",
        "2. Ajusta tu zona con «zona America/Bogota» para que llegue a tu hora local.",
        "3. Incluye tareas pendientes, las que vencen hoy, gastos del mes y hábitos de los últimos 7 días.",
        "4. Si no tienes datos, no te escribo. Con «resumen off» deja de llegar.",
        "",
        "No es un recordatorio puntual: avisarte a una hora concreta todavía no está soportado.",
      ].join("\n"),
      en: [
        "The digest is a message I send you, without you writing first:",
        "",
        "1. Enable it with \"digest daily\" (every day) or \"digest weekly\" (Mondays only).",
        "2. Set your zone with \"timezone America/Bogota\" so it arrives at your local time.",
        "3. It includes pending tasks, tasks due today, this month's spending and the last 7 days of habits.",
        "4. If there's no data, I won't message you. \"digest off\" stops it.",
        "",
        "It's not a one-off reminder: alerts at a specific time aren't supported yet.",
      ].join("\n"),
    },
  },
  link: {
    prompt: { es: "cómo funciona la vinculación", en: "how does linking work" },
    keywords: ["vincular", "vinculacion", "enlazar", "link", "telegram web", "por que vincular", "para que vincular", "conectar"],
    body: {
      es: [
        "Vincular conecta el chat de esta web con tu Telegram para que el asistente te conozca:",
        "",
        "1. En Telegram escribe /vincular y el bot te dará un código de 6 dígitos (caduca en 10 minutos).",
        "2. En la web abre el chat y pulsa «Vincular con Telegram»; pega el código y ya está.",
        "3. El asistente te saluda por tu nombre y usa tu idioma y tono en las respuestas.",
        "",
        "Solo se lee tu nombre, idioma y tono: nunca tus gastos, tareas ni hábitos. Desvincula con /desvincular o desde el chat.",
      ].join("\n"),
      en: [
        "Linking connects this web chat with your Telegram so the assistant gets to know you:",
        "",
        "1. In Telegram send /link and the bot will give you a 6-digit code (valid for 10 minutes).",
        "2. On the web open the chat and press \"Link with Telegram\"; paste the code and you're done.",
        "3. The assistant will greet you by name and use your language and tone in answers.",
        "",
        "Only your name, language and tone are read: never your expenses, tasks or habits. Unlink with /unlink or from the chat.",
      ].join("\n"),
    },
  },
};

/** Detecta de qué función quiere hablar el usuario, aunque use sinónimos. */
export function matchGuideKey(text: string): GuideKey | null {
  const q = norm(text);
  let best: GuideKey | null = null;
  let top = 0;
  for (const key of GUIDE_KEYS) {
    const score = GUIDES[key].keywords.filter((k) => q.includes(norm(k))).length;
    if (score > top) {
      top = score;
      best = key;
    }
  }
  return top > 0 ? best : null;
}
