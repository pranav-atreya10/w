// Tiny quiz bowl game model so every number on the page adds up.
// A game is 20 tossups. A tossup can be powered (15), gotten (10) or go dead;
// a team that buzzes wrong early loses 5 (a neg). Getting a tossup earns a bonus worth 0, 10, 20 or 30.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tossup(rand, strengthA = 0.5) {
  const neg = rand() < 0.14 ? (rand() < 0.5 ? 'a' : 'b') : null;
  const dead = rand() < 0.08;
  let team = null;
  if (!dead) {
    team = rand() < strengthA ? 'a' : 'b';
    if (neg === team) team = team === 'a' ? 'b' : 'a';
  }
  const kind = team ? (rand() < 0.22 ? 'power' : 'ten') : null;
  const bonus = team ? [0, 10, 10, 20, 20, 20, 30, 30][Math.floor(rand() * 8)] : 0;
  return { team, kind, bonus, neg };
}

export function score(events) {
  let a = 0;
  let b = 0;
  for (const e of events) {
    if (e.neg === 'a') a -= 5;
    if (e.neg === 'b') b -= 5;
    if (e.team) {
      const pts = (e.kind === 'power' ? 15 : 10) + e.bonus;
      if (e.team === 'a') a += pts;
      else b += pts;
    }
  }
  return { a, b };
}

export function makeGame(seed, played, strengthA) {
  const rand = rng(seed);
  const events = Array.from({ length: played }, () => tossup(rand, strengthA));
  return { rand, events, strengthA };
}

export const TOSSUPS_PER_GAME = 20;
