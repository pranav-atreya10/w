import { StrictMode, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate, stagger } from 'animejs';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';

import './styles/base.css';
import './styles/signup.css';
import Logo from './components/Logo';
import ThemeToggle from './components/ThemeToggle';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Field({ label, error, hint, children, id }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      <p className="field__msg" id={`${id}-msg`} aria-live="polite">
        {error || hint || ''}
      </p>
    </div>
  );
}

function Rule({ ok, children }) {
  return (
    <li className={ok ? 'is-ok' : ''}>
      <span className="rule__dot" aria-hidden="true">
        {ok && <Check size={11} strokeWidth={3} />}
      </span>
      {children}
      <span className="sr-only">{ok ? ' — done' : ' — not yet'}</span>
    </li>
  );
}

function AuthForm() {
  const params = new URLSearchParams(location.search);
  const [mode, setMode] = useState(params.get('mode') === 'signin' ? 'signin' : 'signup');
  const [role, setRole] = useState(params.get('role') === 'coach' ? 'coach' : 'director');
  const [values, setValues] = useState({ name: '', email: '', org: '', password: '' });
  const [touched, setTouched] = useState({});
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | busy | done
  const formRef = useRef(null);
  const id = useId();
  const signup = mode === 'signup';

  const rules = {
    length: values.password.length >= 8,
    number: /\d/.test(values.password),
    letter: /[a-zA-Z]/.test(values.password)
  };
  const errors = {
    name: signup && !values.name.trim() ? 'Add your name so moderators know who’s running things.' : '',
    email: !values.email.trim() ? 'Enter your email.' : !EMAIL.test(values.email.trim()) ? 'That email looks incomplete. Check for a typo.' : '',
    password: signup ? (!Object.values(rules).every(Boolean) ? 'Your password needs all three of the checks below.' : '') : !values.password ? 'Enter your password.' : ''
  };
  const visibleError = k => (touched[k] ? errors[k] : '');

  useEffect(() => {
    if (reduced() || !formRef.current) return;
    animate(formRef.current.querySelectorAll('.reveal'), {
      opacity: { from: 0, to: 1 },
      y: { from: 10, to: 0 },
      duration: 600,
      delay: stagger(40),
      ease: 'outExpo'
    });
  }, [mode]);

  useEffect(() => {
    const url = new URL(location.href);
    if (mode === 'signin') url.searchParams.set('mode', 'signin');
    else url.searchParams.delete('mode');
    history.replaceState(null, '', url);
    document.title = mode === 'signin' ? 'Sign in — Cobalt' : 'Create your account — Cobalt';
  }, [mode]);

  const set = k => e => setValues(v => ({ ...v, [k]: e.target.value }));
  const blur = k => () => setTouched(t => ({ ...t, [k]: true }));

  const submit = e => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    const firstBad = ['name', 'email', 'password'].find(k => errors[k]);
    if (firstBad) {
      const el = document.getElementById(`${id}-${firstBad}`);
      el?.focus();
      if (!reduced() && el) animate(el, { x: [0, -6, 6, -4, 4, 0], duration: 320, ease: 'inOutQuad' });
      return;
    }
    setStatus('busy');
    // No backend is wired up in this build: hook your auth provider in here.
    setTimeout(() => setStatus('done'), 900);
  };

  if (status === 'done') {
    return (
      <div className="auth__done" role="status">
        <svg viewBox="0 0 52 52" className="done-check" aria-hidden="true">
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-16" />
        </svg>
        <h1>{signup ? `You’re in, ${values.name.trim().split(' ')[0]}.` : 'Welcome back.'}</h1>
        <p>
          {signup ? (
            <>
              We sent a link to <strong>{values.email.trim()}</strong>. Open it to confirm your email, then set up your first {role === 'coach' ? 'practice' : 'tournament'}.
            </>
          ) : (
            <>You’re signed in as <strong>{values.email.trim()}</strong>.</>
          )}
        </p>
        <a href="/" className="btn btn--ghost">
          <ArrowLeft size={16} aria-hidden="true" /> Back to the home page
        </a>
      </div>
    );
  }

  return (
    <form ref={formRef} className="auth__form" onSubmit={submit} noValidate aria-busy={status === 'busy'}>
      <div className="reveal">
        <h1 className="auth__title">{signup ? 'Create your Cobalt account' : 'Sign in to Cobalt'}</h1>
        <p className="auth__sub">{signup ? 'Free while we’re in early access. Moderators never need an account.' : 'Good to see you again.'}</p>
      </div>

      {signup && (
        <div className="reveal">
          <span className="field__label" id={`${id}-role`}>
            I’m a
          </span>
          <div className="seg seg--full" role="radiogroup" aria-labelledby={`${id}-role`}>
            {[
              ['director', 'Tournament director'],
              ['coach', 'Coach']
            ].map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={role === v} className={role === v ? 'is-on' : ''} onClick={() => setRole(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      {signup && (
        <div className="reveal">
          <Field label="Full name" id={`${id}-name`} error={visibleError('name')}>
            <input
              id={`${id}-name`}
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={set('name')}
              onBlur={blur('name')}
              aria-invalid={!!visibleError('name')}
              aria-describedby={`${id}-name-msg`}
              placeholder="Alex Rivera"
            />
          </Field>
        </div>
      )}

      <div className="reveal">
        <Field label="Email" id={`${id}-email`} error={visibleError('email')}>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            onChange={set('email')}
            onBlur={() => {
              setValues(v => ({ ...v, email: v.email.trim().toLowerCase() }));
              blur('email')();
            }}
            aria-invalid={!!visibleError('email')}
            aria-describedby={`${id}-email-msg`}
            placeholder="you@school.org"
          />
        </Field>
      </div>

      {signup && (
        <div className="reveal">
          <Field label={role === 'coach' ? 'School or club' : 'School or organization'} id={`${id}-org`} hint="Optional. Shown on your public standings.">
            <input id={`${id}-org`} name="organization" autoComplete="organization" value={values.org} onChange={set('org')} aria-describedby={`${id}-org-msg`} placeholder="Northside Prep Academic Team" />
          </Field>
        </div>
      )}

      <div className="reveal">
        <Field label="Password" id={`${id}-password`} error={visibleError('password')}>
          <div className="pw">
            <input
              id={`${id}-password`}
              name="password"
              type={show ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'current-password'}
              value={values.password}
              onChange={set('password')}
              onBlur={blur('password')}
              aria-invalid={!!visibleError('password')}
              aria-describedby={`${id}-password-msg${signup ? ` ${id}-rules` : ''}`}
            />
            <button type="button" className="pw__toggle" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        {signup && (
          <ul className="rules" id={`${id}-rules`} role="list">
            <Rule ok={rules.length}>8 or more characters</Rule>
            <Rule ok={rules.letter}>A letter</Rule>
            <Rule ok={rules.number}>A number</Rule>
          </ul>
        )}
        {!signup && (
          <a className="auth__forgot" href="mailto:hello@cobaltqb.com?subject=Password%20reset">
            Forgot your password?
          </a>
        )}
      </div>

      <div className="reveal">
        <button type="submit" className={`btn btn--light btn--block submit${status === 'busy' ? ' is-busy' : ''}`} disabled={status === 'busy'}>
          <span className="submit__label">
            {signup ? 'Create account' : 'Sign in'} <ArrowRight size={16} aria-hidden="true" />
          </span>
          <span className="submit__spin" aria-hidden="true" />
        </button>
        {signup && (
          <p className="auth__fine">
            By creating an account you agree to the terms of use. Questions? <a href="mailto:hello@cobaltqb.com">hello@cobaltqb.com</a>
          </p>
        )}
      </div>

      <p className="auth__switch reveal">
        {signup ? 'Already have an account?' : 'New to Cobalt?'}{' '}
        <button
          type="button"
          onClick={() => {
            setMode(signup ? 'signin' : 'signup');
            setTouched({});
          }}
        >
          {signup ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </form>
  );
}

function Signup() {
  return (
    <div className="auth">
      <div className="auth__panel">
        <header className="auth__top">
          <Logo href="/" />
          <div className="auth__top-actions">
            <ThemeToggle />
            <a href="/" className="auth__back">
              <ArrowLeft size={14} aria-hidden="true" /> Home
            </a>
          </div>
        </header>
        <main className="auth__main">
          <AuthForm />
        </main>
        <footer className="auth__foot">© {new Date().getFullYear()} Cobalt · Built for the quiz bowl community</footer>
      </div>
      <aside className="auth__art" aria-hidden="true">
        <div className="auth__quote">
          <p>Seeds in, standings out.</p>
          <div className="auth__mini">
            <div className="auth__mini-row">
              <span>Room 208</span>
              <span>Northside Prep A</span>
              <span className="mono">245</span>
            </div>
            <div className="auth__mini-row">
              <span />
              <span>Crestview A</span>
              <span className="mono">190</span>
            </div>
            <div className="auth__mini-foot">
              <span className="live-dot" /> Tossup 15 of 20
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Signup />
  </StrictMode>
);
