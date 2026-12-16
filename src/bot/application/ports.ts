import type { ChatTurn } from "../../config/chat";
import type { BotLocale } from "../domain/knowledge";
import type { Action, Tone, UserData } from "../domain/types";

/** Puertos: lo que la lógica necesita del mundo exterior. Las implementaciones viven en infrastructure/. */
export interface UserStore {
  load(chatId: number): Promise<UserData>;
  save(chatId: number, data: UserData): Promise<void>;
}
/** Memoria corta por chat: se guarda aparte de los datos para poder escribir aunque no haya cambios. */
export interface HistoryStore {
  load(chatId: number): Promise<ChatTurn[]>;
  save(chatId: number, turns: ChatTurn[]): Promise<void>;
  clear(chatId: number): Promise<void>;
}
/** Perfil mínimo que el chat web puede leer tras un vínculo explícito. Nunca incluye gastos, tareas ni hábitos. */
export type LinkedProfile = { name?: string; locale?: BotLocale; tone?: Tone };
/** Códigos de un solo uso y relación visitante↔chat de Telegram. */
export interface LinkStore {
  issue(chatId: number, code: string): Promise<boolean>;
  claim(code: string): Promise<number | null>;
  bind(visitorId: string, chatId: number): Promise<void>;
  get(visitorId: string): Promise<number | null>;
  unbind(visitorId: string): Promise<void>;
  unbindChat(chatId: number): Promise<void>;
}
export type Agent = (text: string, locale: BotLocale, today: string, history?: ChatTurn[], tone?: Tone) => Promise<Action | null>;
export type Answerer = (question: string, locale: BotLocale, history?: ChatTurn[], tone?: Tone) => Promise<string | null>;
/** Archivo saliente (CSV, PDF…). `content` viaja ya codificado para no depender de Node en la capa de aplicación. */
export type OutgoingDocument = { filename: string; content: Uint8Array; mime: string };
/** Envía texto y, si el canal lo soporta, documentos. `sendDocument` es opcional (los tests usan un emisor plano). */
export type Sender = ((chatId: number, text: string, menu?: string[]) => Promise<void>) & {
  sendDocument?: (chatId: number, document: OutgoingDocument) => Promise<void>;
};

import type { RateLimiter } from "../../shared/application/ports";
export type { RateLimiter };
/** Directorio de chats con resumen activo y marca de "ya enviado hoy". */
export interface DigestSubscribers {
  list(): Promise<number[]>;
}
export interface DigestClaims {
  claim(chatId: number, day: string): Promise<boolean>;
  release(chatId: number, day: string): Promise<void>;
}
/** Conversa con contexto: recibe los últimos mensajes y devuelve la respuesta (o null si la IA falla). */
export type Converser = (history: ChatTurn[], locale: BotLocale, profile?: LinkedProfile) => Promise<string | null>;
export type ChatDeps = {
  converser: Converser | null;
  limiter: RateLimiter;
  links: LinkStore | null;
  users: UserStore | null;
};

export type Deps = {
  store: UserStore | null; // null = Upstash sin configurar
  history: HistoryStore | null; // null = Upstash sin configurar
  links: LinkStore | null; // null = Upstash sin configurar
  agent: Agent | null; // null = sin key de Groq
  answerer: Answerer | null;
  isAllowed: (chatId: number) => boolean;
  today: () => string;
};
