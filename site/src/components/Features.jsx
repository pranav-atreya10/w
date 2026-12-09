import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { animate, stagger } from 'animejs';
import { ArrowLeftRight, Check, Shuffle, WifiOff } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';

gsap.registerPlugin(Flip);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Run a FLIP reorder: capture positions, change state, animate from the old spots. */
function useFlip(scope, deps) {
  const snap = useRef(null);
  const capture = () => {
    if (!scope.current || reduced()) return;
    snap.current = Flip.getState(scope.current.querySelectorAll('[data-flip]'));
  };
  useLayoutEffect(() => {
    if (!snap.current) return;
    Flip.from(snap.current, { duration: 0.5, ease: 'expo.out', absolute: false });
    snap.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return capture;
}

/* ---------------- Format builder ---------------- */
function FormatCanvas() {
  const ref = useRef(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const paths = [...svg.querySelectorAll('.fc-edge')];
    paths.forEach(p => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = reduced() ? '0' : `${len}`;
    });
    if (reduced()) return;
    let played = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || played) return;
        played = true;
        animate(svg.querySelectorAll('.fc-node'), { opacity: { from: 0, to: 1 }, duration: 500, delay: stagger(45), ease: 'outQuad' });
        paths.forEach((p, i) => animate(p, { strokeDashoffset: 0, duration: 900, delay: 250 + i * 45, ease: 'inOutQuad' }));
      },
      { threshold: 0.4 }
    );
    io.observe(svg);
    return () => io.disconnect();
  }, []);

  const pools = ['Pool A', 'Pool B', 'Pool C', 'Pool D'];
  return (
    <svg ref={ref} viewBox="0 0 520 230" className="fc" aria-hidden="true">
      {pools.map((p, i) => (
        <path key={p} className="fc-edge" d={`M118 ${28 + i * 52} C 180 ${28 + i * 52}, 180 ${i < 2 ? 70 : 160}, 236 ${i < 2 ? 70 : 160}`} />
      ))}
      {[70, 160].map((y, i) => (
        <path key={y} className="fc-edge" d={`M352 ${y} C 400 ${y}, 400 ${i === 0 ? 50 : 180}, 420 ${i === 0 ? 50 : 180}`} />
      ))}
      <path className="fc-edge fc-edge--x" d="M300 92 C 320 115, 320 115, 300 138" />
      {pools.map((p, i) => (
        <g key={p} className="fc-node" transform={`translate(10 ${12 + i * 52})`}>
          <rect width="108" height="32" rx="8" />
          <text x="12" y="20">{p}</text>
          <text x="96" y="20" className="fc-dim" textAnchor="end">
            6
          </text>
        </g>
      ))}
      <g className="fc-node" transform="translate(236 54)">
        <rect width="116" height="32" rx="8" className="fc-hi" />
        <text x="12" y="20">Upper playoffs</text>
      </g>
      <g className="fc-node" transform="translate(236 144)">
        <rect width="116" height="32" rx="8" />
        <text x="12" y="20">Lower playoffs</text>
      </g>
      <g className="fc-node" transform="translate(420 34)">
        <rect width="92" height="32" rx="8" className="fc-hi" />
        <text x="12" y="20">Final</text>
      </g>
      <g className="fc-node" transform="translate(420 164)">
        <rect width="92" height="32" rx="8" />
        <text x="12" y="20">Consolation</text>
      </g>
      <text x="326" y="119" className="fc-dim fc-small">
        crossover
      </text>
    </svg>
  );
}

/* ---------------- Seeding ---------------- */
const TEAMS = [
  { name: 'Northside Prep A', rating: 94 },
  { name: 'Oakridge A', rating: 88 },
  { name: 'Valley Regional A', rating: 81 },
  { name: 'Crestview A', rating: 77 },
  { name: 'Brookside A', rating: 72 },
  { name: 'Westview B', rating: 63 }
];
function Seeding() {
  const scope = useRef(null);
  const [order, setOrder] = useState([4, 1, 5, 0, 3, 2]);
  const seeded = order.every((t, i) => t === i);
  const capture = useFlip(scope, [order]);
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    capture();
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };
  return (
    <div className="mini" ref={scope}>
      <ol className="seeds">
        {order.map((t, i) => (
          <li key={TEAMS[t].name} data-flip data-flip-id={TEAMS[t].name} className="seed">
            <span className="seed__n">{i + 1}</span>
            <span className="seed__name">{TEAMS[t].name}</span>
            <span className="seed__btns">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${TEAMS[t].name} up`}>
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Move ${TEAMS[t].name} down`}>
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        onClick={() => {
          capture();
          setOrder(seeded ? [4, 1, 5, 0, 3, 2] : [0, 1, 2, 3, 4, 5]);
        }}
      >
        <Shuffle size={14} aria-hidden="true" /> {seeded ? 'Reset order' : 'Auto-fill seeds'}
      </button>
    </div>
  );
}

/* ---------------- Room assignment ---------------- */
const ROOM_MATCHES = [
  { id: 'm1', label: 'Oakridge A · Westview B' },
  { id: 'm2', label: 'Crestview A · Brookside A' },
  { id: 'm3', label: 'Valley Reg. A · Southlake C' },
  { id: 'm4', label: 'Northside A · Briarwood B' }
];
function Rooms() {
  const scope = useRef(null);
  const [slots, setSlots] = useState(['m1', 'm2', 'm3', 'm4']);
  const [picked, setPicked] = useState(null);
  const capture = useFlip(scope, [slots]);
  const rooms = ['204', '208', '212', '215'];
  const choose = i => {
    if (picked === null) return setPicked(i);
    if (picked === i) return setPicked(null);
    capture();
    const next = [...slots];
    [next[picked], next[i]] = [next[i], next[picked]];
    setSlots(next);
    setPicked(null);
  };
  return (
    <div className="mini" ref={scope}>
      <div className="rooms">
        {rooms.map((r, i) => {
          const m = ROOM_MATCHES.find(x => x.id === slots[i]);
          return (
            <div key={r} className="room">
              <span className="room__n">Room {r}</span>
              <button
                type="button"
                data-flip
                data-flip-id={m.id}
                className={`room__match${picked === i ? ' is-picked' : ''}`}
                onClick={() => choose(i)}
                aria-pressed={picked === i}
              >
                {m.label}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mini__hint" aria-live="polite">
        <ArrowLeftRight size={14} aria-hidden="true" />
        {picked === null ? 'Pick a match, then the room to move it to.' : `Now pick where room ${rooms[picked]}'s match goes. They swap.`}
      </p>
    </div>
  );
}

/* ---------------- Moderator scoresheet ---------------- */
function Scoresheet() {
  const [tu, setTu] = useState(9);
  const [a, setA] = useState(165);
  const [b, setB] = useState(140);
  const [phase, setPhase] = useState('tossup'); // tossup | bonus
  const [bonus, setBonus] = useState([false, false, false]);
  const [warn, setWarn] = useState('');

  const tossupFor = (team, pts) => {
    if (team === 'a') setA(v => v + pts);
    else setB(v => v + pts);
    if (pts < 0) return; // a neg: the other team can still buzz
    setPhase(team);
    setBonus([false, false, false]);
    setWarn('');
  };
  const finishBonus = () => {
    const pts = bonus.filter(Boolean).length * 10;
    if (pts > 30) {
      setWarn('A bonus can’t be worth more than 30.');
      return;
    }
    if (phase === 'a') setA(v => v + pts);
    else setB(v => v + pts);
    setPhase('tossup');
    setTu(t => (t >= 20 ? 1 : t + 1));
  };
  return (
    <div className="mini phone">
      <div className="phone__bar">
        <span>Room 212 · TU {tu}</span>
        <span className="chip chip--dim">
          <WifiOff size={12} aria-hidden="true" /> Saved offline
        </span>
      </div>
      <div className="phone__score">
        <div>
          <span>Briarwood B</span>
          <AnimatedNumber value={a} />
        </div>
        <div>
          <span>Valley Reg. A</span>
          <AnimatedNumber value={b} />
        </div>
      </div>
      {phase === 'tossup' ? (
        <div className="keys">
          {['a', 'b'].map(t => (
            <div key={t} className="keys__row">
              <button type="button" onClick={() => tossupFor(t, 15)}>
                15
              </button>
              <button type="button" onClick={() => tossupFor(t, 10)}>
                10
              </button>
              <button type="button" className="neg" onClick={() => tossupFor(t, -5)}>
                −5
              </button>
            </div>
          ))}
          <button type="button" className="keys__dead" onClick={() => setTu(t => (t >= 20 ? 1 : t + 1))}>
            Dead tossup
          </button>
        </div>
      ) : (
        <div className="keys">
          <p className="keys__label">Bonus for {phase === 'a' ? 'Briarwood B' : 'Valley Reg. A'}: tap the parts they got</p>
          <div className="keys__row">
            {bonus.map((on, i) => (
              <button
                type="button"
                key={i}
                className={on ? 'is-on' : ''}
                aria-pressed={on}
                onClick={() => setBonus(bs => bs.map((x, j) => (j === i ? !x : x)))}
              >
                Part {i + 1}
              </button>
            ))}
          </div>
          <button type="button" className="keys__done" onClick={finishBonus}>
            Add {bonus.filter(Boolean).length * 10} points
          </button>
          {warn && <p className="keys__warn">{warn}</p>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Live standings ---------------- */
const STANDINGS = [
  { team: 'Northside Prep A', w: 4, l: 0, ppb: 21.4 },
  { team: 'Oakridge A', w: 3, l: 1, ppb: 19.8 },
  { team: 'Crestview A', w: 3, l: 1, ppb: 18.1 },
  { team: 'Valley Regional A', w: 2, l: 2, ppb: 17.6 },
  { team: 'Brookside A', w: 2, l: 2, ppb: 15.2 }
];
function Standings() {
  const scope = useRef(null);
  const [rows, setRows] = useState(STANDINGS);
  const capture = useFlip(scope, [rows]);
  useEffect(() => {
    if (reduced()) return;
    const el = scope.current;
    let id;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (!e.isIntersecting) return;
      id = setInterval(() => {
        capture();
        setRows(prev => {
          // one more round finishes: a random upset between two neighbours
          const i = 1 + Math.floor(Math.random() * (prev.length - 2));
          const next = prev.map(r => ({ ...r }));
          next[i] = { ...next[i], w: next[i].w + 1, ppb: +(next[i].ppb + 0.6).toFixed(1) };
          next[i - 1] = { ...next[i - 1], l: next[i - 1].l + 1, ppb: +(next[i - 1].ppb - 0.4).toFixed(1) };
          const sorted = next.sort((x, y) => y.w - x.w || y.ppb - x.ppb);
          if (sorted[0].w + sorted[0].l > 9) return STANDINGS;
          return sorted;
        });
      }, 2600);
    });
    io.observe(el);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="mini" ref={scope}>
      <div className="standings">
        <div className="standings__row standings__row--head">
          <span>#</span>
          <span>Team</span>
          <span>W–L</span>
          <span>PPB</span>
        </div>
        {rows.map((r, i) => (
          <div key={r.team} data-flip data-flip-id={r.team} className="standings__row">
            <span className="standings__rank">{i + 1}</span>
            <span>{r.team}</span>
            <span className="mono">
              {r.w}–{r.l}
            </span>
            <span className="mono">
              <AnimatedNumber value={r.ppb} format={v => v.toFixed(1)} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Advancement ---------------- */
function Advancement() {
  const [cut, setCut] = useState(2);
  const pool = [
    { team: 'Oakridge A', w: 5, ppb: 20.1 },
    { team: 'Crestview A', w: 4, ppb: 18.6 },
    { team: 'Westview B', w: 4, ppb: 17.9 },
    { team: 'Southlake C', w: 2, ppb: 12.4 },
    { team: 'Lakeshore B', w: 1, ppb: 10.8 }
  ];
  const tie = pool[cut - 1] && pool[cut] && pool[cut - 1].w === pool[cut].w;
  return (
    <div className="mini">
      <div className="adv">
        {pool.map((t, i) => (
          <div key={t.team} className={`adv__row${i < cut ? ' is-in' : ''}`}>
            <span>{t.team}</span>
            <span className="mono">{t.w}W</span>
            <span className="mono">{t.ppb.toFixed(1)}</span>
            {i === cut - 1 && <span className="adv__cut" aria-hidden="true" />}
          </div>
        ))}
      </div>
      <div className="adv__controls">
        <span id="cutoff-label">Top</span>
        <div className="seg" role="radiogroup" aria-labelledby="cutoff-label">
          {[1, 2, 3].map(n => (
            <button key={n} type="button" role="radio" aria-checked={cut === n} className={cut === n ? 'is-on' : ''} onClick={() => setCut(n)} aria-label={`Top ${n} advance`}>
              {n}
            </button>
          ))}
        </div>
        <span>advance</span>
      </div>
      <p className={`mini__hint${tie ? ' is-warn' : ''}`} aria-live="polite">
        {tie ? (
          <>Tie at the cutoff ({pool[cut - 1].w} wins each). Broken by points per bonus.</>
        ) : (
          <>
            <Check size={14} aria-hidden="true" /> No tie at the cutoff.
          </>
        )}
      </p>
    </div>
  );
}

const FEATURES = [
  { id: 'format', title: 'Format builder', body: 'Map out prelim pools, rebracketed playoffs and crossover rounds on one visual canvas.', Visual: FormatCanvas, wide: true },
  { id: 'seeding', title: 'Seeding and registration', body: 'Register schools, teams and players, then set seeds by hand or auto-fill them.', Visual: Seeding },
  { id: 'scoresheets', title: 'Moderator scoresheets', body: 'Moderators score from any device with a room code, no account needed. Impossible bonus math gets caught, and progress is saved if the Wi-Fi drops.', Visual: Scoresheet, tall: true },
  { id: 'rooms', title: 'Room assignment', body: 'Move a match to a room and it swaps with the match already there. No repeat rooms.', Visual: Rooms },
  { id: 'standings', title: 'Live public standings', body: 'Players, coaches and families follow the standings from their own phones.', Visual: Standings },
  { id: 'advancement', title: 'Advancement between stages', body: 'Teams move into championship and consolation brackets on their own, with ties flagged at the cutoff.', Visual: Advancement, wide: true }
];

export default function Features() {
  const list = useMemo(() => FEATURES, []);
  return (
    <div className="bento">
      {list.map(({ id, title, body, Visual, wide, tall }) => (
        <article key={id} className={`card bento__card${wide ? ' is-wide' : ''}${tall ? ' is-tall' : ''}`}>
          <div className="bento__visual">
            <Visual />
          </div>
          <div className="bento__copy">
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
