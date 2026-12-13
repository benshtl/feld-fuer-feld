import type { Lesson, StageInfo } from './types';
import { STAGE1 } from './stage1';
import { STAGE2 } from './stage2';

export const LESSONS: Lesson[] = [...STAGE1, ...STAGE2];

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
    n: 3, title: 'Die ersten eigenen Partien', goal: 'Das Gelernte praktisch anwenden', ready: false,
    lessons: ['Kleine Übungspartien', 'Spielerische Aufgaben mit wenigen Figuren', 'König und Dame gegen König', 'König und Turm gegen König', 'Einfache Mattaufgaben', 'Bedrohte Figuren erkennen', 'Eigene Figuren schützen'].map((title) => ({ title })),
  },
  {
    n: 4, title: 'Schachstrategie verstehen', goal: 'Warum ein Zug gut ist', ready: false,
    lessons: ['Das Zentrum kontrollieren', 'Figuren entwickeln', 'Den König schützen', 'Warum die Rochade wichtig ist', 'Figuren nicht unnötig verlieren', 'Materialvorteile verstehen', 'Gute und schlechte Figuren erkennen', 'Bauernstruktur verstehen', 'Offene Linien nutzen', 'Wann sollte man Figuren tauschen?'].map((title) => ({ title })),
  },
  {
    n: 5, title: 'Taktisches Schach', goal: 'Gabeln, Fesselungen, Mattkombinationen', ready: false,
    lessons: ['Doppelschach', 'Schachgabel', 'Fesselung', 'Spieß', 'Abzugsangriff', 'Doppelangriff', 'Ablenkung', 'Überlastung', 'Matt in einem Zug', 'Matt in zwei Zügen', 'Mattkombinationen'].map((title) => ({ title })),
  },
  {
    n: 6, title: 'Schacheröffnungen', goal: 'Eröffnungen verstehen statt auswendig lernen', ready: false,
    lessons: ['Italienische Partie', 'Spanische Partie', 'Londoner System', 'Damengambit', 'Sizilianische Verteidigung', 'Französische Verteidigung', 'Caro-Kann-Verteidigung', 'Slawische Verteidigung'].map((title) => ({ title })),
  },
  {
    n: 7, title: 'Fortgeschrittenes Schach', goal: 'Mittelspiel, Endspiel, Berechnung', ready: false,
    lessons: ['Mittelspiel verstehen', 'Positionsspiel', 'Bauernendspiele', 'Turmendspiele', 'König aktiv einsetzen', 'Berechnung von Zugfolgen', 'Kandidatenzüge erkennen', 'Gegnerische Pläne verstehen', 'Eigene Partien analysieren'].map((title) => ({ title })),
  },
];

/** Nächste offene Lektion (oder null, wenn alle verfügbaren erledigt sind) */
export function nextLesson(done: (id: string) => boolean): Lesson | null {
  return LESSONS.find((l) => !done(l.id)) ?? null;
}

export const STAGE_DONE_TEXT: Record<number, string> = {
  1: 'Du kennst jetzt Brett, Figuren und das Schlagen.',
  2: 'Du kennst jetzt alle Schachregeln – du kannst richtige Partien spielen!',
};

export function isUnlocked(id: string, done: (id: string) => boolean): boolean {
  const i = LESSONS.findIndex((l) => l.id === id);
  if (i <= 0) return true;
  return done(LESSONS[i - 1].id);
}
