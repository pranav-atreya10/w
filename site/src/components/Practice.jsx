import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';

gsap.registerPlugin(Flip);

// [name, season: [heard, powers, tens, negs], last five practices: [heard, powers, tens, negs]]
const PLAYERS = [
  ['Maya R.', [240, 22, 41, 9], [60, 7, 11, 2]],
  ['Theo K.', [240, 18, 44, 6], [60, 3, 10, 3]],
  ['Priya S.', [220, 15, 38, 5], [60, 6, 12, 1]],
  ['Jonah L.', [240, 12, 40, 8], [60, 2, 9, 2]],
  ['Ava C.', [200, 10, 31, 4], [60, 4, 9, 1]],
  ['Sam O.', [240, 9, 33, 7], [60, 3, 8, 3]],
  ['Lena W.', [180, 7, 24, 3], [40, 2, 6, 0]],
  ['Diego M.', [220, 8, 26, 9], [60, 1, 9, 2]],
  ['Noor A.', [200, 5, 24, 4], [60, 2, 7, 1]],
  ['Eli F.', [240, 4, 27, 6], [60, 1, 5, 2]],
  ['Grace H.', [160, 3, 17, 2], [40, 1, 5, 1]],
  ['Owen T.', [220, 3, 21, 8], [60, 0, 6, 1]],
  ['Ruby P.', [180, 2, 16, 3], [60, 1, 4, 1]],
  ['Kai N.', [200, 1, 17, 5], [60, 0, 3, 2]],
  ['Isla B.', [140, 1, 10, 2], [40, 0, 3, 1]],
  ['Felix D.', [160, 0, 11, 4], [40, 0, 2, 1]]
];

const pptuh = ([heard, p, t, n]) => (15 * p + 10 * t - 5 * n) / heard;
const TEAMS = ['A', 'B', 'C', 'D'];

export default function Practice() {
  const [mode, setMode] = useState('season');
  const scope = useRef(null);
  const snap = useRef(null);

  const ranked = useMemo(() => {
    const idx = mode === 'season' ? 1 : 2;
    return PLAYERS.map(p => ({ name: p[0], stats: p[idx], v: pptuh(p[idx]) })).sort((a, b) => b.v - a.v);
  }, [mode]);
  const max = ranked[0].v;

  useLayoutEffect(() => {
    if (!snap.current) return;
    Flip.from(snap.current, { duration: 0.6, ease: 'expo.out' });
    snap.current = null;
  }, [mode]);

  const switchTo = m => {
    if (m === mode) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && scope.current) {
      snap.current = Flip.getState(scope.current.querySelectorAll('[data-flip]'));
    }
    setMode(m);
  };

  return (
    <div className="board" ref={scope}>
      <div className="board__head">
        <div>
          <strong>Practice stats</strong>
          <span className="board__sub">Ranked by points per tossup heard</span>
        </div>
        <div className="seg" role="radiogroup" aria-label="Time range">
          <button type="button" role="radio" aria-checked={mode === 'season'} className={mode === 'season' ? 'is-on' : ''} onClick={() => switchTo('season')}>
            Season
          </button>
          <button type="button" role="radio" aria-checked={mode === 'recent'} className={mode === 'recent' ? 'is-on' : ''} onClick={() => switchTo('recent')}>
            Last 5 practices
          </button>
        </div>
      </div>
      <div className="board__cols">
        {TEAMS.map((team, t) => (
          <div key={team} className="board__team">
            <div className="board__label">
              <span className={`team-chip team-chip--${team}`}>{team}</span> team
            </div>
            {ranked.slice(t * 4, t * 4 + 4).map((p, i) => (
              <div key={p.name} data-flip data-flip-id={p.name} className="player">
                <span className="player__rank">{t * 4 + i + 1}</span>
                <span className="player__name">{p.name}</span>
                <span className="player__val mono">{p.v.toFixed(2)}</span>
                <span className="player__bar" style={{ '--w': Math.max(p.v / max, 0.04) }} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
