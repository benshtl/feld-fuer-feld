/* Was gerade auf dem Brett passiert – damit der Lehrer passend antworten kann */
import { useSyncExternalStore } from 'react';
import type { Color } from '../chess/core';

export interface TeacherContext {
  kind: 'partie' | 'lektion';
  title: string;
  fen?: string;
  startFen?: string;
  moves?: string[];
  userColor?: Color;
  task?: string;
  level?: number;
  updatedAt: number;
}

let ctx: TeacherContext | null = null;
const listeners = new Set<() => void>();

export function setTeacherContext(c: Omit<TeacherContext, 'updatedAt'> | null) {
  ctx = c ? { ...c, updatedAt: Date.now() } : null;
  listeners.forEach((l) => l());
}
export function getTeacherContext() { return ctx; }
export function useTeacherContext() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => ctx, () => ctx);
}

/* Frage, die beim Öffnen des Lehrers direkt gestellt werden soll */
let pendingQuestion: string | null = null;
export function askTeacher(q: string) { pendingQuestion = q; }
export function takePendingQuestion() { const q = pendingQuestion; pendingQuestion = null; return q; }
