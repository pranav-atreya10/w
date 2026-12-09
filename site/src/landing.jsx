import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { animate, stagger } from "animejs";
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  Menu,
  Monitor,
  X,
} from "lucide-react";

import "./styles/base.css";
import "./styles/landing.css";
import Logo from "./components/Logo";
import BracketField from "./components/BracketField";
import Dashboard from "./components/Dashboard";
import Features from "./components/Features";
import Practice from "./components/Practice";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;
function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el)
        setTimeout(
          () => lenis?.scrollTo(el, { immediate: true, offset: -64 }),
          50,
        );
    }
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
    };
  }, []);
}

function goTo(e, id) {
  const el = document.getElementById(id);
  if (!el) return;
  e?.preventDefault();
  if (lenis)
    lenis.scrollTo(el, { offset: id === "top" ? 0 : -64, duration: 1.2 });
  else el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
  history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

const LINKS = [
  { id: "why", label: "Why Cobalt" },
  { id: "how", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "practice", label: "Practice" },
];

function Nav() {
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    LINKS.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) io.observe(el);
    });
    const hero = document.getElementById("top");
    if (hero) io.observe(hero);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (open) lenis?.stop();
    else lenis?.start();
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (e, id) => {
    setOpen(false);
    goTo(e, id);
  };

  return (
    <header
      className={`nav${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}
    >
      <div className="wrap nav__inner">
        <Logo href="#top" onClick={(e) => go(e, "top")} />
        <nav className="nav__links" aria-label="Sections">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={(e) => go(e, l.id)}
              className={active === l.id ? "is-active" : ""}
              aria-current={active === l.id ? "true" : undefined}
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav__actions">
          <a href="/signup.html?mode=signin" className="nav__signin">
            Sign in
          </a>
          <a href="/signup.html" className="btn btn--light btn--sm">
            Sign up
          </a>
        </div>
        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-sheet"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      <div id="nav-sheet" className="nav__sheet" hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.id} href={`#${l.id}`} onClick={(e) => go(e, l.id)}>
            {l.label}
          </a>
        ))}
        <div className="nav__sheet-actions">
          <a href="/signup.html?mode=signin" className="btn btn--ghost">
            Sign in
          </a>
          <a href="/signup.html" className="btn btn--light">
            Sign up
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const root = useRef(null);
  useGSAP(
    () => {
      if (reduced()) return;
      // entrance: the words rise out of a soft blur, then the app unfolds from its tilt
      animate(".hero__title .w", {
        opacity: { from: 0, to: 1 },
        y: { from: 18, to: 0 },
        filter: { from: "blur(10px)", to: "blur(0px)" },
        duration: 1100,
        delay: stagger(70, { start: 100 }),
        ease: "outExpo",
      });
      animate(".hero__lede, .hero__ctas", {
        opacity: { from: 0, to: 1 },
        y: { from: 12, to: 0 },
        duration: 900,
        delay: stagger(90, { start: 520 }),
        ease: "outExpo",
      });
      gsap.from(".stage", {
        opacity: 0,
        y: 60,
        duration: 1.6,
        delay: 0.55,
        ease: "expo.out",
      });
      // the Linear move: the tilted app flattens as you scroll into it
      const mm = gsap.matchMedia();
      mm.add("(min-width: 641px)", () => {
        gsap.fromTo(
          ".stage__plane",
          { rotateX: 24, rotateZ: -7, rotateY: 9, scale: 0.94, y: 0 },
          {
            rotateX: 0,
            rotateZ: 0,
            rotateY: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ".stage",
              start: "top 85%",
              end: "center 55%",
              scrub: 0.6,
            },
          },
        );
      });
    },
    { scope: root },
  );

  const words = "Seeds in, standings out.".split(" ");
  return (
    <section className="hero" id="top" ref={root} aria-labelledby="hero-title">
      <BracketField className="hero__field" />
      <div className="hero__glow" aria-hidden="true" />
      <div className="wrap hero__copy">
        <h1 className="hero__title" id="hero-title">
          {words.map((w, i) => (
            <span key={i}>
              <span className="w">{w}</span>
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>
        <p className="hero__lede">
          Quiz bowl tournament software. Draw your format, seed the field,
          assign rooms and moderators, and run every round from one tab.
        </p>
        <div className="hero__ctas">
          <a href="/signup.html" className="btn btn--light">
            Start a tournament <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a
            href="#practice"
            className="btn btn--ghost"
            onClick={(e) => goTo(e, "practice")}
          >
            Open practice stats
          </a>
        </div>
      </div>
      <div className="stage">
        <div className="stage__plane">
          <Dashboard />
        </div>
      </div>
    </section>
  );
}

function Proof() {
  const items = [
    "Prelim pools",
    "Rebracketed playoffs",
    "Crossover rounds",
    "Championship brackets",
    "Consolation brackets",
    "Round robins",
  ];
  return (
    <section className="proof" aria-labelledby="proof-title">
      <div className="wrap">
        <h2 id="proof-title" className="proof__title">
          Built by a veteran quiz bowl player and tournament director.
          <span> Handles the formats your tournament actually runs.</span>
        </h2>
        <ul className="proof__list" role="list">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Why() {
  return (
    <section className="section why" id="why" aria-labelledby="why-title">
      <div className="wrap">
        <div className="split-head">
          <h2 id="why-title" className="h2">
            Tournaments are hard enough to run.
          </h2>
          <p className="lede">
            Most directors pick between heavy desktop apps with steep learning
            curves and huge spreadsheets that break the moment a staffer types
            the wrong number. What’s missing is something simple that still
            bends to the formats, schedules and exceptions that make every
            tournament different.
          </p>
        </div>
        <div className="compare">
          <article className="card compare__card compare__card--old">
            <div className="compare__visual" aria-hidden="true">
              <div className="old-app">
                <Monitor size={18} />
                <span>Desktop app · v3.2</span>
                <span className="old-app__menu">
                  File Edit Rounds Tools Reports Window Help
                </span>
              </div>
              <div className="sheet">
                {["A", "B", "C", "D"].map((c) => (
                  <span key={c} className="sheet__h">
                    {c}
                  </span>
                ))}
                {[
                  "Oakridge",
                  "285",
                  "190",
                  "#REF!",
                  "Westview",
                  "210",
                  "#REF!",
                  "=B3+",
                ].map((v, i) => (
                  <span
                    key={i}
                    className={
                      v.startsWith("#") || v.startsWith("=") ? "sheet__err" : ""
                    }
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
            <h3>The usual options</h3>
            <p>
              Desktop apps handle the math, but someone spends all day punching
              numbers in. Spreadsheets bend, then break, and one wrong cell can
              delay a tournament by hours.
            </p>
          </article>
          <article className="card compare__card compare__card--new">
            <div className="compare__visual" aria-hidden="true">
              <div className="one-tab">
                <div className="one-tab__bar">
                  <i />
                  <i />
                  <i />
                  <span>cobaltqb.com</span>
                </div>
                <div className="one-tab__body">
                  {["Seeding", "Rooms", "Live scores", "Standings"].map(
                    (t, i) => (
                      <span key={t} style={{ "--i": i }}>
                        <FileSpreadsheet size={13} /> {t}
                        <em>✓</em>
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
            <h3>How Cobalt works</h3>
            <p>
              Seeding, room assignments, live score entry and standings live in
              one modern tab, with room for whatever makes your tournament its
              own. Less time rebracketing. More time running a great day.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    title: "Set up",
    body: "Draw prelims, playoffs and crossovers as stages and pools. Register teams, seed them, and list your rooms and staff.",
    visual: (
      <div className="step-vis step-vis--setup" aria-hidden="true">
        {["Prelims", "Playoffs", "Finals"].map((s, i) => (
          <span key={s} style={{ "--i": i }}>
            {s}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "Run",
    body: "Cobalt places teams into pools and builds every round. Swap teams, reorder pools and move rooms before you publish the schedule.",
    visual: (
      <div className="step-vis step-vis--run" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={i === 5 ? "is-hot" : ""} />
        ))}
      </div>
    ),
  },
  {
    title: "Results",
    body: "Moderators report scores, standings update on their own, and results are ready to export when the last buzzer sounds.",
    visual: (
      <div className="step-vis step-vis--results" aria-hidden="true">
        {[0.92, 0.74, 0.61, 0.43].map((w, i) => (
          <span key={i} style={{ "--w": w }} />
        ))}
        <em>
          <Download size={12} /> standings.csv
        </em>
      </div>
    ),
  },
];

function How() {
  const root = useRef(null);
  useGSAP(
    () => {
      if (reduced()) return;
      gsap.fromTo(
        ".steps__fill",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".steps",
            start: "top 75%",
            end: "bottom 60%",
            scrub: 0.5,
          },
        },
      );
      gsap.utils.toArray(".step").forEach((el, i) => {
        ScrollTrigger.create({
          trigger: ".steps",
          start: `top+=${i * 18}% 70%`,
          onEnter: () => el.classList.add("is-lit"),
          onLeaveBack: () => el.classList.remove("is-lit"),
        });
      });
    },
    { scope: root },
  );
  return (
    <section
      className="section how"
      id="how"
      ref={root}
      aria-labelledby="how-title"
    >
      <div className="wrap">
        <div className="split-head">
          <h2 id="how-title" className="h2">
            From seeding to final standings.
          </h2>
          <p className="lede">
            Three stages, one place. Everything you set up in the morning flows
            straight into the results you post at night.
          </p>
        </div>
        <div className="steps">
          <div className="steps__line" aria-hidden="true">
            <span className="steps__fill" />
          </div>
          <ol className="steps__list" role="list">
            {STEPS.map((s) => (
              <li key={s.title} className="card step">
                {s.visual}
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section className="section" id="features" aria-labelledby="features-title">
      <div className="wrap">
        <div className="split-head">
          <h2 id="features-title" className="h2">
            Built for tournament day.
          </h2>
          <p className="lede">
            Every card below works. Swap a room, reseed the field, or score a
            tossup the way a moderator would.
          </p>
        </div>
        <Features />
      </div>
    </section>
  );
}

function PracticeSection() {
  return (
    <section
      className="section practice"
      id="practice"
      aria-labelledby="practice-title"
    >
      <div className="practice__glow" aria-hidden="true" />
      <div className="wrap practice__grid">
        <div className="practice__copy">
          <h2 id="practice-title" className="h2">
            Settle your A, B, C and D teams with data.
          </h2>
          <p className="lede">
            Log each practice and rank players by points per tossup heard
            instead of a hunch. Switch the range and watch the rosters sort
            themselves.
          </p>
          <a href="/signup.html?role=coach" className="btn btn--light">
            Open practice stats <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <Practice />
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <BracketField className="closing__field" intensity={0.7} />
      <div className="wrap closing__inner">
        <h2 id="closing-title" className="h2">
          Run your next tournament
          <br />
          from one tab.
        </h2>
        <div className="hero__ctas">
          <a href="/signup.html" className="btn btn--light">
            Get started <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a href="mailto:hello@cobaltqb.com" className="btn btn--ghost">
            Talk to us
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Logo href="#top" onClick={(e) => goTo(e, "top")} />
          <p>
            Tournament management, live scorekeeping and practice tracking for
            quiz bowl directors and coaches.
          </p>
        </div>
        <nav className="footer__col" aria-label="Product">
          <h3>Product</h3>
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={(e) => goTo(e, l.id)}>
              {l.label}
            </a>
          ))}
        </nav>
        <nav className="footer__col" aria-label="Account">
          <h3>Account</h3>
          <a href="/signup.html">Sign up</a>
          <a href="/signup.html?mode=signin">Sign in</a>
        </nav>
        <div className="footer__col">
          <h3>Contact</h3>
          <a href="mailto:hello@cobaltqb.com">hello@cobaltqb.com</a>
          <span>Questions or bug reports welcome.</span>
        </div>
      </div>
      <div className="wrap footer__base">
        <span>© {new Date().getFullYear()} Cobalt</span>
        <span>Built for the quiz bowl community.</span>
      </div>
    </footer>
  );
}

function Landing() {
  useSmoothScroll();
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Proof />
        <Why />
        <How />
        <FeaturesSection />
        <PracticeSection />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
);
