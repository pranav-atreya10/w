import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  DoorOpen,
  GitFork,
  LayoutGrid,
  Search,
  Target,
  Trophy,
  Users
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import { LogoMark } from './Logo';
import { makeGame, score, tossup, TOSSUPS_PER_GAME } from '../lib/quizbowl';

const ROOMS = [
  { room: '204', a: 'Oakridge A', b: 'Westview B', seed: 104, played: 13, s: 0.6 },
  { room: '208', a: 'Northside Prep A', b: 'Crestview A', seed: 103, played: 11, s: 0.55 },
  { room: '212', a: 'Briarwood B', b: 'Valley Regional A', seed: 100, played: 7, s: 0.42 },
  { room: '215', a: 'Brookside A', b: 'Southlake C', seed: 100, played: 12, s: 0.66, protest: true },
  { room: '219', a: 'Harbor Hill A', b: 'Maple Grove B', seed: 101, played: 20, s: 0.58 },
  { room: '223', a: 'Eastfield A', b: 'Lakeshore B', seed: 107, played: 5, s: 0.5 }
];

// each room has a moderator entering scores from their own device
const MODS = {
  '204': { name: 'Priya', color: '#f5b544' },
  '208': { name: 'Marcus', color: '#3ddc97' },
  '212': { name: 'Dana', color: '#ff8fb1' },
  '215': { name: 'Leo', color: '#7c9bff' },
  '219': { name: 'Sam', color: '#c9a3ff' },
  '223': { name: 'Jordan', color: '#5ad1e6' }
};

function initialGames() {
  return ROOMS.map(r => ({ ...r, ...makeGame(r.seed, r.played, r.s) }));
}

function Status({ g }) {
  const n = g.events.length;
  if (n >= TOSSUPS_PER_GAME) return <span className="chip chip--green">Final</span>;
  if (g.protest) return <span className="chip chip--amber">Protest · TU {n + 1}</span>;
  return (
    <span className="chip chip--blue">
      <span className="live-dot" /> TU {n + 1}
    </span>
  );
}

function Cell({ e, i }) {
  if (!e) return <span className="tu tu--empty">{i + 1}</span>;
  const cls = e.team ? `tu tu--${e.team} ${e.kind === 'power' ? 'tu--power' : ''}` : 'tu tu--dead';
  const label = e.team ? `${e.kind === 'power' ? 15 : 10}+${e.bonus}` : 'dead';
  return (
    <span className={cls} title={`Tossup ${i + 1}: ${label}${e.neg ? `, neg by ${e.neg.toUpperCase()}` : ''}`}>
      {e.team ? (e.kind === 'power' ? 15 : 10) : '–'}
      {e.neg && <i className="tu__neg" aria-hidden="true" />}
    </span>
  );
}

export default function Dashboard({ live = true }) {
  const [games, setGames] = useState(initialGames);
  const [selected, setSelected] = useState(1);

  const [cursor, setCursor] = useState(null);
  const mainRef = useRef(null);
  const rowRefs = useRef([]);
  const gamesRef = useRef(games);
  gamesRef.current = games;

  // A moderator's cursor moves to their room's score, then the tossup lands.
  // The motion shows who changed what, so the live numbers never come from nowhere.
  useEffect(() => {
    if (!live || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = [];
    const step = () => {
      const prev = gamesRef.current;
      const open = prev.map((g, i) => (g.events.length < TOSSUPS_PER_GAME && !g.protest ? i : -1)).filter(i => i >= 0);
      if (!open.length) {
        setCursor(null);
        setGames(initialGames());
        return;
      }
      const pick = open[Math.floor(Math.random() * open.length)];
      const row = rowRefs.current[pick];
      const main = mainRef.current;
      if (!row || !main) return;
      const target = row.querySelector('.matches__score') || row;
      const m = main.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const mod = MODS[prev[pick].room];
      setCursor({ i: pick, x: t.left - m.left + t.width * 0.55, y: t.top - m.top + t.height * 0.6, ...mod, flip: t.left - m.left + t.width * 0.55 > m.width - 170, clicking: false });
      timers.push(
        setTimeout(() => {
          setGames(cur => cur.map((g, i) => (i === pick ? { ...g, events: [...g.events, tossup(g.rand, g.strengthA)] } : g)));
          setCursor(c => c && { ...c, clicking: true });
        }, 900),
        setTimeout(() => setCursor(c => c && { ...c, clicking: false }), 1250)
      );
    };
    const id = setInterval(step, 2600);
    timers.push(setTimeout(step, 900));
    return () => {
      clearInterval(id);
      timers.forEach(clearTimeout);
    };
  }, [live]);

  const sel = games[selected];
  const selScore = useMemo(() => score(sel.events), [sel.events]);
  const finals = games.filter(g => g.events.length >= TOSSUPS_PER_GAME).length;

  return (
    <div className="app" role="region" aria-label="Live preview of the Cobalt app: round 4 matches by room and a moderator scoresheet">
      <aside className="app__side" aria-hidden="true">
        <div className="app__ws">
          <LogoMark size={18} />
          <span>Fall Invitational</span>
          <ChevronDown size={14} />
        </div>
        <div className="app__search">
          <Search size={13} /> Search
          <kbd>/</kbd>
        </div>
        <nav className="app__nav">
          <span className="is-on">
            <LayoutGrid size={14} /> Overview
          </span>
          <span>
            <GitFork size={14} /> Format
          </span>
          <span>
            <Users size={14} /> Teams <em>24</em>
          </span>
          <span>
            <DoorOpen size={14} /> Rooms <em>8</em>
          </span>
          <span>
            <CalendarDays size={14} /> Schedule
          </span>
          <span>
            <Trophy size={14} /> Standings
          </span>
          <span>
            <Target size={14} /> Practice
          </span>
        </nav>
        <div className="app__group">Stages</div>
        <nav className="app__nav">
          <span>
            <i className="dot dot--blue" /> Prelims <em>live</em>
          </span>
          <span>
            <i className="dot" /> Playoffs
          </span>
          <span>
            <i className="dot" /> Consolation
          </span>
        </nav>
      </aside>

      <section className="app__main" ref={mainRef}>
        <header className="app__head">
          <div>
            <span className="app__crumb">Prelims</span>
            <span className="app__sep">/</span>
            <strong>Round 4</strong>
          </div>
          <div className="app__meta">
            <BarChart3 size={13} /> {finals} of {games.length} final
          </div>
        </header>
        <div className="matches">
          <div className="matches__row matches__row--head">
            <span>Room</span>
            <span>Match</span>
            <span>Score</span>
            <span>Status</span>
          </div>
          {games.map((g, i) => {
            const s = score(g.events);
            const pct = Math.min(g.events.length / TOSSUPS_PER_GAME, 1);
            return (
              <button
                type="button"
                key={g.room}
                ref={el => (rowRefs.current[i] = el)}
                style={cursor?.i === i ? { '--mod': cursor.color } : undefined}
                className={`matches__row${i === selected ? ' is-selected' : ''}${cursor?.i === i ? ' is-editing' : ''}`}
                onClick={() => setSelected(i)}
              >
                <span className="matches__room">
                  {g.room}
                </span>
                <span className="matches__teams">
                  <span className={s.a >= s.b ? 'lead' : ''}>{g.a}</span>
                  <span className={s.b > s.a ? 'lead' : ''}>{g.b}</span>
                  <span className="bar" style={{ '--p': pct }} />
                </span>
                <span className="matches__score">
                  <AnimatedNumber value={s.a} />
                  <span className="dash">–</span>
                  <AnimatedNumber value={s.b} />
                </span>
                <span>
                  <Status g={g} />
                </span>
              </button>
            );
          })}
        </div>
        {cursor && (
          <div
            className={`mod-cursor${cursor.clicking ? ' is-clicking' : ''}${cursor.flip ? ' is-flip' : ''}`}
            style={{ '--mod': cursor.color, transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
            aria-hidden="true"
          >
            <svg width="16" height="18" viewBox="0 0 16 18">
              <path d="M1 1l13 7.2-6 1.3-2.6 5.8L1 1z" fill="var(--mod)" stroke="#05070d" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span>{cursor.name} · Room {games[cursor.i].room}</span>
          </div>
        )}
      </section>

      <section className="app__detail" aria-hidden="true">
        <header className="app__head">
          <div>
            <span className="app__crumb">Room {sel.room}</span>
          </div>
          <span className="chip">Code Q7K-2M</span>
        </header>
        <div className="sheet-score">
          <div>
            <span className="sheet-score__team">{sel.a}</span>
            <AnimatedNumber className="sheet-score__num" value={selScore.a} />
          </div>
          <div>
            <span className="sheet-score__team">{sel.b}</span>
            <AnimatedNumber className="sheet-score__num" value={selScore.b} />
          </div>
        </div>
        <div className="tus">
          {Array.from({ length: TOSSUPS_PER_GAME }, (_, i) => (
            <Cell key={i} e={sel.events[i]} i={i} />
          ))}
        </div>
        <div className="legend">
          <span>
            <i className="tu-key tu-key--a" /> {sel.a.split(' ')[0]}
          </span>
          <span>
            <i className="tu-key tu-key--b" /> {sel.b.split(' ')[0]}
          </span>
          <span>
            <i className="tu-key tu-key--neg" /> Neg
          </span>
        </div>
        <div className="checks">
          <div className="check is-ok">Bonus math checks out</div>
          <div className="check">Saved on this device</div>
        </div>
      </section>
    </div>
  );
}
