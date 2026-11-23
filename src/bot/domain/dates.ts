import { DEFAULT_TIMEZONE } from "./types";

/** Fecha (YYYY-MM-DD) en la zona del usuario. `now` es inyectable para poder probarla. */
export const todayIn = (timeZone: string, now: Date = new Date()): string =>
  now.toLocaleDateString("en-CA", { timeZone });

/** Día de la semana corto ("Mon") en la zona indicada: decide cuándo toca el resumen semanal. */
export const weekdayIn = (timeZone: string, now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(now);

/** Hora (0-23) en la zona indicada: permite saludar por la mañana, tarde o noche. */
export const hourIn = (timeZone: string, now: Date = new Date()): number =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));

/** Zona por defecto del bot mientras el usuario no elige otra. */
export const bogotaToday = (now: Date = new Date()): string => todayIn(DEFAULT_TIMEZONE, now);
