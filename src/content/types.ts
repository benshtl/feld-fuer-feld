import type { Color, PieceType } from '../chess/core';
import type { Arrow, MarkKind } from '../ui/Board';

export type Marks = Record<string, MarkKind>;
export type Goal = 'check' | 'mate' | 'escape' | 'escape-king' | 'escape-capture' | 'escape-block' | 'castle' | 'castle-k' | 'castle-q' | 'ep' | 'promote' | 'promote-q' | 'promote-n';
export type TapTarget = string[] | 'light' | 'dark' | { file: string } | { rank: number } | { piece: string };

interface Base { text: string; hint?: string }

export type Step =
  | (Base & { t: 'info'; fen?: string; marks?: Marks; arrows?: Arrow[]; labels?: Record<string, string>; coords?: boolean; gallery?: boolean; values?: boolean; demo?: string[]; preview?: string; orientation?: Color })
  | (Base & { t: 'explore'; fen: string; moves: number })
  | (Base & { t: 'stars'; fen: string; stars: string[]; dots?: boolean })
  | (Base & { t: 'capture'; fen: string; dots?: boolean })
  | (Base & { t: 'tap'; fen?: string; targets: TapTarget; coords?: boolean; marks?: Marks })
  | (Base & { t: 'find'; fen?: string; seq: string[]; coords?: boolean })
  | (Base & { t: 'select'; fen: string; piece: string; coords?: boolean })
  | (Base & { t: 'quiz'; fen?: string; marks?: Marks; arrows?: Arrow[]; coords?: boolean; options: string[]; answer: number; explain: string; why?: (string | null)[] })
  | (Base & { t: 'move'; fen: string; accept?: string[]; goal?: Goal; success: string; wrong?: Record<string, string>; only?: string[]; arrows?: Arrow[]; marks?: Marks; dots?: boolean; lastMove?: [string, string] })
  | (Base & { t: 'place'; fen: string; piece: string; squares: string[]; all?: boolean })
  | { t: 'check'; text?: string };

export interface Lesson {
  id: string;
  stage: number;
  n: number;
  title: string;
  goal: string;
  topic: string;
  minutes: number;
  steps: Step[];
}

export interface StageInfo {
  n: number;
  title: string;
  goal: string;
  lessons: { title: string }[];
  ready: boolean;
}

export type { Color, PieceType };
