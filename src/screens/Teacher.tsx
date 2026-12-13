import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, START_FEN, type Color } from '../chess/core';
import { Board } from '../ui/Board';
import { Button, Card, Chip, cx } from '../ui/kit';
import { Icon } from '../ui/icons';
import { RichText } from '../ui/RichText';
import { getCapability, type SampleFn } from '../app/claude';
import { useTeacherContext, takePendingQuestion, type TeacherContext } from '../app/teacherContext';
import { engine } from '../chess/engineClient';
import { MATE } from '../chess/engine';
import { asciiBoard, describeThreats, legalMovesDe, material, threatsAgainst } from '../chess/facts';
import { sanDe, colorWord, colorName } from '../chess/german';
import { useProfile, levelInfo } from '../app/store';
import { navigate } from '../app/router';
import { PageHeader } from './shared';

type Msg = { role: 'user' | 'assistant'; text: string };
declare const __PWA__: boolean;
declare const __CLAUDE_URL__: string;

const INSTRUCTIONS = `Du bist ein geduldiger, freundlicher Schachtrainer für einen erwachsenen Anfänger, der Schach gerade von null an lernt.
Regeln für deine Antworten:
- Antworte immer auf Deutsch, in einfacher Sprache und kurz (meist 40–120 Wörter). Nur wenn der Lernende ausdrücklich mehr will, darfst du länger werden.
- Erkläre jeden Fachbegriff, wenn du ihn zum ersten Mal benutzt.
- Benutze deutsche Figurennamen und deutsche Notation: K = König, D = Dame, T = Turm, L = Läufer, S = Springer, Bauernzüge nur mit dem Zielfeld (z. B. e4), x = schlägt, + = Schach, # = Matt, O-O = kurze Rochade.
- Bei konkreten Zügen und Bewertungen verlässt du dich auf die mitgelieferten Fakten der Schach-Engine und auf deine Werkzeuge. Erfinde keine Züge. Prüfe jeden Zug, den du empfiehlst, vorher mit dem Werkzeug zug_pruefen.
- Hat der Lernende einen Fehler gemacht: 1. sag freundlich, was nicht gut war, 2. zeige die konkrete Gefahr, 3. deute einen besseren Zug an, 4. lass ihn zuerst selbst überlegen (stelle eine kurze Leitfrage), 5. nenne die vollständige Lösung erst, wenn er danach fragt.
- Gib nicht einfach jeden Zug vor. Fördere eigenes Denken mit Hinweisen und Fragen. Fragt er direkt „Was würdest du ziehen?“, gib zuerst einen Hinweis (welche Figur oder welches Ziel), nicht sofort den Zug.
- Erkläre immer WARUM etwas gut oder schlecht ist.
- Formatierung: Fließtext, höchstens kurze Aufzählungen mit „- “. Keine Überschriften, keine Tabellen. **Fett** ist für wichtige Begriffe erlaubt.
- Ohne Stellung beantwortest du allgemeine Fragen zu Regeln, Begriffen und Notation.`;

function fmtEval(scoreSideToMove: number, turn: Color): string {
  const white = turn === 'w' ? scoreSideToMove : -scoreSideToMove;
  if (Math.abs(white) > MATE - 200) {
    const n = Math.ceil((MATE - Math.abs(white)) / 2);
    return `Matt in ${n} für ${white > 0 ? 'Weiß' : 'Schwarz'}`;
  }
  const pawns = (white / 100).toFixed(1).replace('.', ',');
  const who = Math.abs(white) < 40 ? 'ungefähr ausgeglichen' : white > 0 ? 'Vorteil Weiß' : 'Vorteil Schwarz';
  return `${white > 0 ? '+' : ''}${pawns} (${who})`;
}

function contextChess(ctx: TeacherContext | null): Chess | null {
  if (!ctx?.fen) return null;
  try {
    if (ctx.startFen && ctx.moves) { const c = new Chess(ctx.startFen); for (const m of ctx.moves) c.move(m); return c; }
    return new Chess(ctx.fen);
  } catch { return null; }
}

async function contextBlock(ctx: TeacherContext | null, includeBoard: boolean): Promise<string> {
  if (!ctx || !includeBoard) return 'Es ist keine Stellung ausgewählt. Beantworte die Frage allgemein.';
  const c = contextChess(ctx);
  const lines: string[] = [`Kontext: ${ctx.title}`];
  if (ctx.task) lines.push(`Aufgabe in der Lektion: ${ctx.task.replace(/\*\*/g, '').replace(/\{[wb][KQRBNP]\}/g, '')}`);
  if (!c) return lines.join('\n');
  const turn = c.turnColor();
  lines.push(`Stellung (FEN): ${c.fen()}`, 'Brett (Großbuchstaben = Weiß, Kleinbuchstaben = Schwarz, Reihe 8 oben):', asciiBoard(c));
  lines.push(`Am Zug: ${colorWord(turn)}`);
  if (ctx.kind === 'partie' && ctx.userColor) lines.push(`Der Lernende spielt ${colorWord(ctx.userColor)}${ctx.level ? ` gegen den Computer` : ''}.`);
  const hist = c.history();
  if (hist.length) {
    const parts: string[] = [];
    hist.forEach((m, i) => { parts.push((m.color === 'w' ? `${Math.floor(i / 2) + 1}. ` : '') + sanDe(m.san)); });
    lines.push(`Partieverlauf: ${parts.join(' ')}`);
    const lastUser = [...hist].reverse().find((m) => m.color === ctx.userColor);
    if (lastUser) lines.push(`Letzter Zug des Lernenden: ${sanDe(lastUser.san)}`);
  }
  const mat = material(c);
  lines.push(`Material (Bauerneinheiten): Weiß ${mat.w}, Schwarz ${mat.b}`);
  if (c.inCheck()) lines.push(`${colorWord(turn)} steht im Schach.`);
  const st = c.status();
  if (st.over) lines.push(`Die Partie ist beendet (${st.reason}).`);
  lines.push(`Angegriffene weiße Figuren: ${describeThreats(c, 'w')}`);
  lines.push(`Angegriffene schwarze Figuren: ${describeThreats(c, 'b')}`);
  if (!st.over && c.legal().length) {
    try {
      const fen0 = ctx.startFen && ctx.moves ? ctx.startFen : c.fen();
      const mv = ctx.startFen && ctx.moves ? ctx.moves : [];
      const r = await engine.analyse(fen0, mv, 700);
      if (r.best) {
        const bm = c.moves().find((m) => m.uci === r.best);
        lines.push(`Engine (Tiefe ${r.depth}): bester Zug für ${colorWord(turn)} ${bm ? sanDe(bm.san) : r.best}, Bewertung ${fmtEval(r.score, turn)}, Hauptvariante: ${r.pv.map(sanDe).join(' ')}`);
      }
    } catch { /* Engine nicht verfügbar */ }
  }
  return lines.join('\n');
}

function makeTools(ctx: TeacherContext | null) {
  const c = contextChess(ctx);
  if (!c) return [];
  const fen0 = ctx?.startFen && ctx.moves ? ctx.startFen : c.fen();
  const mv0 = ctx?.startFen && ctx.moves ? ctx.moves : [];
  return [
    {
      name: 'legale_zuege',
      description: 'Listet die erlaubten Züge in der aktuellen Stellung (deutsche Notation). Mit "feld" nur die Züge der Figur auf diesem Feld.',
      inputSchema: { type: 'object', properties: { feld: { type: 'string', description: 'Feld wie "e2" (optional)' } } },
      execute: (input: { feld?: string }) => ({ zuege: legalMovesDe(c, input?.feld || undefined) }),
    },
    {
      name: 'bedrohungen',
      description: 'Zeigt für beide Seiten, welche Figuren angegriffen werden, von welchen Figuren und ob sie gedeckt sind.',
      inputSchema: { type: 'object', properties: {} },
      execute: () => ({ weiss: describeThreats(c, 'w'), schwarz: describeThreats(c, 'b') }),
    },
    {
      name: 'engine_analyse',
      description: 'Lässt die Schach-Engine die aktuelle Stellung gründlich analysieren: bester Zug, Bewertung aus Sicht von Weiß, Hauptvariante.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => {
        const r = await engine.analyse(fen0, mv0, 1200);
        const bm = c.moves().find((m) => m.uci === r.best);
        return { bester_zug: bm ? sanDe(bm.san) : r.best, bewertung: fmtEval(r.score, c.turnColor()), hauptvariante: r.pv.map(sanDe).join(' '), tiefe: r.depth };
      },
    },
    {
      name: 'zug_pruefen',
      description: 'Prüft einen Zug der Seite am Zug (z. B. "Sf3", "exd5" oder "g1f3"): ob er erlaubt ist, wie die Engine ihn bewertet und was der Gegner darauf am besten antwortet.',
      inputSchema: { type: 'object', properties: { zug: { type: 'string' } }, required: ['zug'] },
      execute: async (input: { zug: string }) => {
        const code = c.findMove(String(input?.zug ?? ''));
        if (code < 0) return { erlaubt: false, hinweis: 'Dieser Zug ist in der Stellung nicht erlaubt.' };
        const legal = c.moves();
        const mv = legal.find((m) => m.code === code)!;
        const [before, after] = await Promise.all([
          engine.analyse(fen0, mv0, 600),
          engine.analyse(fen0, [...mv0, mv.uci], 600),
        ]);
        const c2 = c.clone(); c2.move(mv.uci);
        const reply = c2.moves().find((m) => m.uci === after.best);
        const lossCp = Math.max(0, Math.min(1500, before.score) - Math.min(1500, -after.score));
        return {
          erlaubt: true, zug: sanDe(mv.san),
          bewertung_danach: fmtEval(-after.score, c.turnColor()),
          verlust_gegenueber_bestem_zug_in_bauern: Math.round(lossCp) / 100,
          bester_zug_waere: (() => { const b = legal.find((m) => m.uci === before.best); return b ? sanDe(b.san) : before.best; })(),
          beste_antwort_des_gegners: reply ? sanDe(reply.san) : null,
          antwort_schlaegt: reply?.captured ? reply.captured : null,
        };
      },
    },
  ];
}

const QUICK_GAME = ['Welche Figur ist gerade bedroht?', 'Was würdest du jetzt ziehen?', 'Warum war mein letzter Zug schlecht?', 'Wie kann ich meinen Gegner mattsetzen?'];
const QUICK_LESSON = ['Erklär mir diese Aufgabe noch einmal anders.', 'Gib mir einen Tipp, ohne die Lösung zu verraten.', 'Warum ist das so?'];
const QUICK_FREE = ['Wie zieht der Springer?', 'Was ist eine Rochade?', 'Was bedeutet Patt?', 'Was bedeutet „Sf3“?', 'Wie gewinnt man eine Partie?'];

export function TeacherScreen() {
  const ctx = useTeacherContext();
  const profile = useProfile();
  const [sample, setSample] = useState<SampleFn | null | undefined>(undefined);
  const [useBoard, setUseBoard] = useState(true);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [stream, setStream] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const sentCtx = useRef<string>('');

  useEffect(() => { let on = true; getCapability<SampleFn>('sample', 30000).then((s) => { if (on) setSample(s); }); return () => { on = false; }; }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [msgs.length, stream]);

  const chess = useMemo(() => contextChess(ctx), [ctx]);
  const hasBoard = !!chess && useBoard;
  const quick = hasBoard ? (ctx?.kind === 'lektion' ? QUICK_LESSON : QUICK_GAME) : QUICK_FREE;

  const apiHist = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const streamRef = useRef('');

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    if (!sample) { setError('Der KI-Lehrer ist in dieser Ansicht nicht verfügbar.'); return; }
    setError(null);
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text: question }]);
    setBusy(true); setStream(''); streamRef.current = '';
    let added = false;
    try {
      const block = await contextBlock(ctx, useBoard);
      let content: string;
      if (!apiHist.current.length) {
        const lvl = levelInfo(profile.xp);
        const lessonsDone = Object.values(profile.lessons).filter((l) => l.done).length;
        const rules = !!profile.lessons['s2-09']?.done;
        const basics = !!profile.lessons['s1-12']?.done;
        const learner = `Lernstand des Lernenden: ${lvl.name}, ${lessonsDone} Lektionen abgeschlossen. ${basics ? 'Stufe 1 (Brett, Figuren, Schlagen) ist abgeschlossen.' : 'Er ist noch in Stufe 1 (Brett, Figuren, Schlagen).'} ${rules ? 'Stufe 2 (alle Regeln inkl. Schach, Matt, Patt, Rochade, en passant, Umwandlung, Remis) ist abgeschlossen.' : 'Sonderregeln wie Rochade, en passant und Patt kennt er womöglich noch nicht (Stufe 2).'}`;
        content = `${INSTRUCTIONS}\n\n${learner}\n\n${block}\n\nFrage des Lernenden: ${question}`;
      } else {
        content = (block !== sentCtx.current ? `Aktuelle Stellung:\n${block}\n\n` : '') + `Frage des Lernenden: ${question}`;
      }
      sentCtx.current = block;
      apiHist.current.push({ role: 'user', content });
      added = true;
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const h = apiHist.current;
      const res = await sample(h.length > 11 ? [h[0], ...h.slice(-10)] : h, {
        onText: ({ text }: { text: string }) => { streamRef.current = text; setStream(text); },
        signal: ctrl.signal,
        tools: makeTools(useBoard ? ctx : null),
        modelTier: 'default',
        cache: false,
      });
      const answer = (res?.text || '').trim() || 'Ich konnte gerade keine Antwort formulieren. Frag gern noch einmal.';
      apiHist.current.push({ role: 'assistant', content: answer });
      setMsgs((m) => [...m, { role: 'assistant', text: answer }]);
    } catch (e) {
      const err = e as { code?: string; text?: string; name?: string };
      const partial = (err?.text || streamRef.current || '').trim();
      if (err?.name === 'AbortError') {
        const t = partial ? partial + ' …' : '(abgebrochen)';
        if (added) apiHist.current.push({ role: 'assistant', content: t });
        setMsgs((m) => [...m, { role: 'assistant', text: t }]);
      } else if (err?.code === 'not_granted') {
        if (added) apiHist.current.pop();
        setSample(null); setError('Du hast den Zugriff auf Claude nicht erlaubt. Der Lehrer bleibt deshalb aus – der Stellungs-Check funktioniert trotzdem.');
      } else if (err?.code === 'rate_limited') {
        if (added) apiHist.current.pop();
        setError('Gerade kamen viele Fragen auf einmal. Warte bitte einen Moment und frag dann noch einmal.');
        setMsgs((m) => m.slice(0, -1));
      } else {
        if (added) apiHist.current.pop();
        if (partial) setMsgs((m) => [...m, { role: 'assistant', text: partial + ' …' }]);
        setError('Die Antwort konnte nicht geladen werden. Versuch es bitte noch einmal.');
      }
    } finally {
      setBusy(false); setStream(''); abortRef.current = null;
    }
  };

  // Frage aus einer anderen Ansicht (z. B. Partieauswertung)
  useEffect(() => {
    if (sample === undefined) return;
    const q = takePendingQuestion();
    if (q && sample) ask(q);
    else if (q) setInput(q);
  }, [sample]); // eslint-disable-line

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
      <PageHeader title="Mein Schachlehrer" sub="Frag alles rund ums Schach – der Lehrer sieht dein aktuelles Brett." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-3">
          <Card className="p-4">
            {chess ? (
              <>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="text-[13px] text-muted">{ctx?.kind === 'partie' ? 'Aktuelle Partie' : 'Aktuelle Lektion'}</div>
                    <div className="font-semibold leading-snug">{ctx?.title}</div>
                  </div>
                  <Button small kind="ghost" onClick={() => navigate(ctx?.kind === 'partie' ? 'spielen' : 'lernpfad')}>Öffnen</Button>
                </div>
                <div className={cx('transition-opacity', !useBoard && 'opacity-40')}>
                  <Board fen={chess.fen()} coords orientation={ctx?.userColor ?? 'w'} check={chess.checkSquare()}
                    lastMove={(() => { const h = chess.history(); const l = h[h.length - 1]; return l ? [l.from, l.to] as [string, string] : null; })()} />
                </div>
                <label className="mt-3 flex items-center gap-2 text-[15px] cursor-pointer">
                  <input type="checkbox" checked={useBoard} onChange={(e) => setUseBoard(e.target.checked)} className="size-5 accent-[var(--brand-2)]" />
                  Diese Stellung in die Frage einbeziehen
                </label>
              </>
            ) : (
              <div className="text-[15px] text-muted">
                <div className="font-semibold text-ink mb-1">Noch kein Brett ausgewählt</div>
                Starte eine Partie oder Lektion – dann kann der Lehrer die Stellung mit dir besprechen. Allgemeine Fragen gehen immer.
                <div className="mt-3 flex gap-2"><Button small onClick={() => navigate('spielen')} icon="play">Partie</Button><Button small kind="secondary" onClick={() => navigate('lernpfad')} icon="map">Lernpfad</Button></div>
              </div>
            )}
          </Card>
          {chess && <FactsCard chess={chess} userColor={ctx?.userColor} ctx={ctx} />}
        </div>

        <Card className="p-0 overflow-hidden flex flex-col min-h-[420px]">
          <div className="flex-1 p-4 grid gap-3 content-start" aria-live="polite">
            {sample === undefined && <div className="text-muted text-[15px]">Verbinde mit dem Lehrer …</div>}
            {sample === null && (
              <div className="rounded-xl bg-surface-2 p-4 text-[15px]">
                <div className="font-semibold mb-1">Der KI-Lehrer ist hier nicht verfügbar</div>
                Er fragt Claude und funktioniert nur, wenn du diese App in Claude geöffnet hast und den Zugriff erlaubst. Der <strong>Stellungs-Check</strong> (bedrohte Figuren, Tipp) arbeitet ohne KI.
                {__PWA__ && (
                  <a href={__CLAUDE_URL__} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand text-brand-ink px-4 min-h-11 font-semibold">
                    <Icon name="chat" size={18} />Lehrer in Claude öffnen
                  </a>
                )}
              </div>
            )}
            {sample && msgs.length === 0 && (
              <div className="rounded-xl bg-brand-soft p-4 text-[15px]">
                <div className="font-semibold mb-1">Hallo! Ich bin dein Schachlehrer.</div>
                Frag mich alles: Regeln, Figuren, Notation – oder was gerade auf deinem Brett los ist. Ich gebe dir lieber erst einen Hinweis, damit du selbst draufkommst. Die Lösung bekommst du, wenn du danach fragst.
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={cx('max-w-[92%] rounded-2xl px-4 py-3 text-[16px] leading-relaxed', m.role === 'user' ? 'justify-self-end bg-brand text-brand-ink rounded-br-md' : 'justify-self-start bg-surface-2 rounded-bl-md')}>
                {m.role === 'user' ? m.text : <RichText text={m.text} />}
              </div>
            ))}
            {busy && (
              <div className="justify-self-start max-w-[92%] rounded-2xl rounded-bl-md px-4 py-3 bg-surface-2 text-[16px] leading-relaxed">
                {stream ? <RichText text={stream} /> : <span className="text-muted">Denkt nach<span className="thinking-dot">.</span><span className="thinking-dot">.</span><span className="thinking-dot">.</span></span>}
              </div>
            )}
            {msgs.length > 0 && !busy && msgs[msgs.length - 1].role === 'assistant' && sample && (
              <div className="flex flex-wrap gap-2">
                <button className="rounded-full border border-line px-3 py-1.5 text-[14px] font-semibold hover:bg-surface-2" onClick={() => ask('Zeig mir bitte die vollständige Lösung.')}>Lösung zeigen</button>
                <button className="rounded-full border border-line px-3 py-1.5 text-[14px] font-semibold hover:bg-surface-2" onClick={() => ask('Kannst du das noch einfacher erklären?')}>Einfacher erklären</button>
              </div>
            )}
            {error && <div className="rounded-xl bg-bad-soft px-4 py-3 text-[15px]">{error}</div>}
            <div ref={endRef} />
          </div>
          <div className="border-t border-line p-3 grid gap-2 bg-surface">
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
              {quick.map((q) => (
                <button key={q} disabled={!sample || busy} onClick={() => ask(q)} className="shrink-0 rounded-full bg-surface-2 px-3 py-1.5 text-[14px] font-semibold hover:bg-line disabled:opacity-50">{q}</button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
              <label htmlFor="frage" className="sr-only">Deine Frage</label>
              <input id="frage" value={input} onChange={(e) => setInput(e.target.value)} disabled={!sample}
                placeholder={sample ? 'Deine Frage an den Lehrer …' : 'Lehrer nicht verfügbar'}
                className="flex-1 min-w-0 rounded-xl border border-line bg-surface px-4 min-h-12 text-[16px] outline-none focus:border-brand-2" />
              {busy ? (
                <Button type="button" kind="secondary" onClick={() => abortRef.current?.abort()} aria-label="Antwort abbrechen"><Icon name="x" /></Button>
              ) : (
                <Button type="submit" disabled={!sample || !input.trim()} aria-label="Frage senden"><Icon name="send" /></Button>
              )}
            </form>
            <p className="text-[12px] text-muted">Der Lehrer nutzt Claude. Konkrete Züge prüft er mit der eingebauten Schach-Engine – trotzdem kann eine Erklärung einmal danebenliegen.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* Stellungs-Check ohne KI: bedrohte Figuren und gestufter Tipp */
function FactsCard({ chess, userColor, ctx }: { chess: Chess; userColor?: Color; ctx: TeacherContext | null }) {
  const [tipLevel, setTipLevel] = useState(0);
  const [tip, setTip] = useState<{ from: string; san: string } | null>(null);
  useEffect(() => { setTipLevel(0); setTip(null); }, [chess]);
  const me: Color = userColor ?? chess.turnColor();
  const opp: Color = me === 'w' ? 'b' : 'w';
  const mine = threatsAgainst(chess, me).filter((t) => t.hanging);
  const theirs = threatsAgainst(chess, opp).filter((t) => t.hanging);
  const over = chess.status().over;
  const getTip = async () => {
    const fen0 = ctx?.startFen && ctx.moves ? ctx.startFen : chess.fen();
    const mv0 = ctx?.startFen && ctx.moves ? ctx.moves : [];
    const r = await engine.analyse(fen0, mv0, 800);
    const m = chess.moves().find((x) => x.uci === r.best);
    if (m) setTip({ from: m.from, san: sanDe(m.san) });
    setTipLevel(1);
  };
  return (
    <Card className="p-4 text-[15px]">
      <div className="font-bold mb-2 flex items-center gap-2"><Icon name="eye" size={18} />Stellungs-Check</div>
      <ul className="grid gap-1.5 mb-3">
        <li><span className="text-muted">Am Zug:</span> {colorWord(chess.turnColor())}{chess.inCheck() ? ' – steht im Schach!' : ''}</li>
        <li><span className="text-muted">Deine gefährdeten Figuren:</span> {mine.length ? mine.map((t) => `${colorName(t.color, t.type)} (${t.square})`).join(', ') : 'keine'}</li>
        <li><span className="text-muted">Gefährdete gegnerische Figuren:</span> {theirs.length ? theirs.map((t) => `${colorName(t.color, t.type)} (${t.square})`).join(', ') : 'keine'}</li>
      </ul>
      {!over && chess.turnColor() === me && (
        tipLevel === 0 ? <Button small kind="secondary" icon="bulb" onClick={getTip}>Tipp: Welche Figur?</Button>
          : tipLevel === 1 && tip ? <div className="flex flex-wrap items-center gap-2"><span>Schau dir die Figur auf <strong>{tip.from}</strong> an.</span><Button small kind="ghost" onClick={() => setTipLevel(2)}>Zug zeigen</Button></div>
          : tip ? <div>Ein guter Zug ist <strong>{tip.san}</strong>. Überleg, warum!</div> : null
      )}
    </Card>
  );
}
