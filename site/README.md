# Cobalt — landing page and sign-up page

A redesign of the cobaltqb.com home page (quiz bowl tournament software) in a dark, Linear-style look with the cobalt theme.

- `index.html` → `src/landing.jsx`: the home page. Nav links scroll to Why Cobalt, How it works, Features and Practice.
- `signup.html` → `src/signup.jsx`: sign up and sign in (`?mode=signin`).

Built with React + Vite, Lenis (smooth scroll), GSAP + ScrollTrigger + Flip (scroll and reorder motion),
anime.js (live score numbers, entrances, line drawing). The hero background is a still gradient; the only moving parts are live data, such as moderator cursors entering scores.
Everything respects "reduce motion".

```bash
npm install
npm run dev
```

Before launch: the sign-up form has no backend yet. Connect your auth provider where `submit` in `src/signup.jsx` says so.
Team names, players and scores in the demo widgets are sample data.
