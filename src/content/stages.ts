import type { Lesson, StageInfo } from './types';
import { STAGE1 } from './stage1';
import { STAGE2 } from './stage2';
import { STAGE3 } from './stage3';
import { STAGE4 } from './stage4';
import { STAGE5 } from './stage5';
import { STAGE6 } from './stage6';
import { STAGE7 } from './stage7';

export const LESSONS: Lesson[] = [...STAGE1, ...STAGE2, ...STAGE3, ...STAGE4, ...STAGE5, ...STAGE6, ...STAGE7];

export function lessonById(id: string): Lesson | undefined { return LESSONS.find((l) => l.id === id); }

export const STAGES: StageInfo[] = [
  {
    n: 1, title: 'Die absoluten Grundlagen', goal: 'Brett und Figuren kennenlernen', ready: true,
    lessons: STAGE1.map((l) => ({ title: l.title })),
  },
  {
    n: 2, title: 'Die Schachregeln verstehen', goal: 'Schach, Matt, Patt und alle Sonderregeln', ready: true,
    lessons: STAGE2.map((l) => ({ title: l.title })),
  },
  {
    n: 3, title: 'Die ersten eigenen Partien', goal: 'Das Gelernte praktisch anwenden', ready: true,
    lessons: STAGE3.map((l) => ({ title: l.title })),
  },
  {
    n: 4, title: 'Schachstrategie verstehen', goal: 'Warum ein Zug gut ist', ready: true,
    lessons: STAGE4.map((l) => ({ title: l.title })),
  },
  {
    n: 5, title: 'Taktisches Schach', goal: 'Gabeln, Fesselungen, Mattkombinationen', ready: true,
    lessons: STAGE5.map((l) => ({ title: l.title })),
  },
  {
    n: 6, title: 'Schacheröffnungen', goal: 'Eröffnungen verstehen statt auswendig lernen', ready: true,
    lessons: STAGE6.map((l) => ({ title: l.title })),
  },
  {
    n: 7, title: 'Fortgeschrittenes Schach', goal: 'Mittelspiel, Endspiel, Berechnung', ready: true,
    lessons: STAGE7.map((l) => ({ title: l.title })),
  },
];

/** Nächste offene Lektion (oder null, wenn alle verfügbaren erledigt sind) */
export function nextLesson(done: (id: string) => boolean): Lesson | null {
  return LESSONS.find((l) => !done(l.id)) ?? null;
}

export const STAGE_DONE_TEXT: Record<number, string> = {
  1: 'Du kennst jetzt Brett, Figuren und das Schlagen.',
  2: 'Du kennst jetzt alle Schachregeln – du kannst richtige Partien spielen!',
  3: 'Du gewinnst Mini-Partien, setzt mit Dame und Turm matt und schützt deine Figuren.',
  4: 'Du weißt jetzt, warum ein Zug gut ist: Zentrum, Entwicklung, Königssicherheit, Struktur.',
  5: 'Gabel, Fesselung, Spieß und Co. – du kennst die wichtigsten taktischen Waffen.',
  6: 'Du kennst acht wichtige Eröffnungen – und vor allem ihre Ideen.',
  7: 'Du hast den ganzen Lernpfad geschafft! Jetzt heißt es: spielen und analysieren.',
};

export function isUnlocked(id: string, done: (id: string) => boolean): boolean {
  const i = LESSONS.findIndex((l) => l.id === id);
  if (i <= 0) return true;
  return done(LESSONS[i - 1].id);
}
