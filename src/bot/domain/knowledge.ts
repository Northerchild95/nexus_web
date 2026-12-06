// Fuente de verdad del bot. Solo afirma lo que es cierto hoy; edítalo cuando cambie el producto.
export type BotLocale = "es" | "en";
type Faq = { keywords: string[]; answer: string; dynamic?: "pricing" };
export type Knowledge = {
  welcome: string;
  welcomePersonal: string;
  unsupported: string;
  fallback: string;
  fallbackWeb: string;
  menu: string[];
  menuPersonal: string[];
  faqs: Faq[];
};

export const KNOWLEDGE: Record<BotLocale, Knowledge> = {
  es: {
    welcome:
      "¡Hola! Soy el asistente de Nexus Life, una app para organizar tus días: foco, tareas, hábitos y gastos. Pregúntame lo que quieras sobre la app.",
    fallback:
      "No tengo esa información. Solo puedo responder preguntas sobre Nexus Life (no registro tareas ni hábitos; para eso está la app). Usa los botones de abajo o pregúntame con otras palabras.",
    fallbackWeb: "No tengo esa información. Solo puedo responder preguntas sobre Nexus Life; prueba con una sugerencia o pregunta con otras palabras.",
    menu: ["Qué es", "Funciones", "Foco", "Tareas", "Hábitos", "Finanzas", "Precio", "Lanzamiento", "Vincular"],
    menuPersonal: ["Mis tareas", "Mis gastos", "Qué es", "Funciones", "Precio", "Lanzamiento", "Vincular"],
    welcomePersonal:
      "¡Hola! Además de responder dudas, guardo tus gastos, tareas y hábitos, y recuerdo lo que hablamos durante 24 h. Prueba: «gasté 18 mil en almuerzo», «tarea pagar internet el viernes», «¿cuánto llevo en comida este mes?». Si te equivocas, dime «deshacer»; cambia mi forma de hablar con «tono directo», activa un resumen con «resumen diario» y empieza de cero con /nuevo.",
    unsupported:
      "Eso todavía no lo puedo hacer (por ejemplo recordatorios o borrar datos antiguos). Sí puedo registrar gastos, tareas y hábitos, consultarlos y deshacer lo último.",
    faqs: [
      { keywords: ["que es", "nexus", "de que trata", "para que sirve"],
        answer: "Nexus Life es una app móvil que reúne en un solo lugar tu foco diario, tus tareas, tus hábitos y tus gastos, para que diseñes tus días con claridad." },
      { keywords: ["funciones", "que hace", "caracteristicas", "incluye"],
        answer: "Tiene modo foco con temporizador y sonidos, tareas con prioridad y fecha límite, hábitos con rachas, control de gastos por categoría, y un resumen con tendencias y logros." },
      { keywords: ["foco", "temporizador", "pomodoro", "concentr"],
        answer: "El modo foco te deja elegir una tarea importante, activar un temporizador y recibir un sonido al pausar o terminar la sesión.\n\nPara ver los pasos, dime «cómo funciona el modo foco»." },
      { keywords: ["tarea", "pendiente", "agenda", "prioridad"],
        answer: "Las tareas tienen prioridad (alta, media o baja), estado y fecha límite. Tu agenda del día se arma con ellas.\n\nPara ver los pasos, dime «cómo creo tareas»." },
      { keywords: ["habito", "racha", "rutina", "diario", "semanal", "mensual", "frecuencia"],
        answer: "Los hábitos pueden ser diarios, semanales o mensuales, y ves tu progreso y tu racha actual.\n\nPara ver los pasos, dime «cómo funcionan los hábitos»." },
      { keywords: ["gasto", "finanza", "dinero", "presupuesto"],
        answer: "En finanzas registras gastos rápido y los ves por categoría, con gráficas, para saber en qué se va tu dinero.\n\nPara ver los pasos, dime «cómo registro gastos»." },
      { keywords: ["precio", "costo", "cuesta", "gratis", "pagar"], dynamic: "pricing",
        answer: "Tenemos tres planes: Gratis, Pro y Life. Pregunta «precio» para ver los valores y las funciones de cada uno." },
      { keywords: ["cuando", "lanzamiento", "disponible", "descargar", "ios", "android", "tienda", "salir"],
        answer: "Nexus Life sigue en desarrollo y aún no hay fecha de lanzamiento ni enlaces de descarga." },
      { keywords: ["resumen", "recordatorio", "aviso", "diario", "semanal"],
        answer: "En un chat autorizado escribe «resumen diario» o «resumen semanal» y te enviaré tus tareas, gastos y hábitos. Con «resumen off» lo desactivas. Ajusta la zona horaria con «zona America/Bogota».\n\nPara ver los pasos, dime «cómo funciona el resumen»." },
      { keywords: ["recuerdas", "lo recuerdas", "memoria", "24", "24 horas", "24h", "lo dije antes", "hablamos antes", "qué recuerdas"],
        answer: "Sí: en chats autorizados recuerdo los últimos mensajes durante 24 horas, para entender correcciones como «no, eran 20 mil». Si quieres empezar de cero, escribe /nuevo. No guardo notas sueltas ni recuerdos permanentes: dime «llámame X» si quieres que recuerde tu nombre." },
      { keywords: ["vincular", "vinculacion", "enlazar", "link", "telegram web", "por que vincular", "para que vincular"],
        answer: "Vincular es opcional: conecta el chat de esta web con tu Telegram para que el asistente te trate por tu nombre y use tu idioma y tono. Solo lee ese perfil: nunca tus gastos, tareas ni hábitos. Escribe /vincular en Telegram, pega aquí el código de 6 dígitos y puedes desvincular cuando quieras.\n\nPara ver los pasos, dime «cómo funciona la vinculación»." },
    ],
  },
  en: {
    welcome:
      "Hi! I'm the Nexus Life assistant. Nexus Life is an app to organize your days: focus, tasks, habits and spending. Ask me anything about it.",
    fallback:
      "I don't have that information. I can only answer questions about Nexus Life (I don't log tasks or habits; the app does that). Use the buttons below or rephrase your question.",
    fallbackWeb: "I don't have that information. I can only answer questions about Nexus Life; try a suggestion or rephrase your question.",
    menu: ["What is it", "Features", "Focus", "Tasks", "Habits", "Finance", "Price", "Release", "Link"],
    menuPersonal: ["My tasks", "My expenses", "What is it", "Features", "Price", "Release", "Link"],
    welcomePersonal:
      "Hi! Besides answering questions, I save your expenses, tasks and habits, and remember our chat for 24 h. Try: \"spent 18k on lunch\", \"task pay internet on Friday\", \"how much have I spent on food this month?\". If you make a mistake, say \"undo\"; change how I talk with \"tone direct\", get a summary with \"digest daily\" and start over with /new.",
    unsupported:
      "I can't do that yet (for example one-off reminders or deleting old data). I can log expenses, tasks and habits, look them up, undo the last action and send you a daily or weekly summary.",
    faqs: [
      { keywords: ["what is", "nexus", "about", "what's it for"],
        answer: "Nexus Life is a mobile app that brings your daily focus, tasks, habits and spending into one place, so you can design your days with clarity." },
      { keywords: ["features", "what does", "includes", "what can"],
        answer: "It has a focus mode with a timer and sounds, tasks with priority and due dates, habits with streaks, spending tracking by category, and a summary with trends and achievements." },
      { keywords: ["focus", "timer", "pomodoro", "concentrat"],
        answer: "Focus mode lets you pick an important task, start a timer and get a sound when you pause or finish the session.\n\nWant the steps? Say \"how does focus mode work\"." },
      { keywords: ["task", "to-do", "todo", "agenda", "priority"],
        answer: "Tasks have a priority (high, medium or low), a status and a due date. Your daily agenda is built from them.\n\nWant the steps? Say \"how do I create tasks\"." },
      { keywords: ["habit", "streak", "routine", "daily", "weekly", "monthly", "frequency"],
        answer: "Habits can be daily, weekly or monthly, and you see your progress and current streak.\n\nWant the steps? Say \"how do habits work\"." },
      { keywords: ["spending", "expense", "finance", "money", "budget"],
        answer: "In finance you log expenses quickly and see them by category, with charts, to know where your money goes.\n\nWant the steps? Say \"how do I log expenses\"." },
      { keywords: ["price", "cost", "free", "pay", "pricing"], dynamic: "pricing",
        answer: "There are three plans: Free, Pro and Life. Ask \"price\" to see the cost and features of each one." },
      { keywords: ["when", "release", "available", "download", "ios", "android", "store", "launch"],
        answer: "Nexus Life is still in development, with no release date or download links yet." },
      { keywords: ["digest", "summary", "reminder", "recap", "daily", "weekly"],
        answer: "In an authorized chat, say \"digest daily\" or \"digest weekly\" and I'll send you your tasks, spending and habits. Say \"digest off\" to stop. Set your time zone with \"timezone America/Bogota\".\n\nWant the steps? Say \"how does the digest work\"." },
      { keywords: ["remember", "memory", "24 hours", "what did i say", "earlier", "before"],
        answer: "Yes: in authorized chats I remember the latest messages for 24 hours, so I can understand corrections like 'no, it was 20k'. Write /new to start over. I don't store loose notes or permanent memories: say \"call me X\" if you want me to remember your name." },
      { keywords: ["link", "linking", "connect telegram", "why link", "what is linking", "enlazar"],
        answer: "Linking is optional: it connects this web chat with your Telegram so the assistant can call you by name and use your language and tone. It only reads that profile: never your expenses, tasks or habits. Type /link in Telegram, paste the 6-digit code here, and you can unlink anytime.\n\nWant the steps? Say \"how does linking work\"." },
    ],
  },
};
