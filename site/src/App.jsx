import { useEffect, useRef, useState } from 'react';
import { Conversation } from '@elevenlabs/client';

async function getSignedUrl(code) {
  const r = await fetch('/api/signed-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.error || 'Could not connect.');
    err.status = r.status;
    throw err;
  }
  return data.signedUrl;
}

function readCode() {
  try { return localStorage.getItem('jarvis-code') || ''; } catch { return ''; }
}
function saveCode(c) {
  try { c ? localStorage.setItem('jarvis-code', c) : localStorage.removeItem('jarvis-code'); } catch {}
}

const LABELS = {
  idle: 'Tap to wake Jarvis',
  connecting: 'Connecting…',
  listening: 'Listening',
  speaking: 'Jarvis is speaking',
  error: 'Something went wrong — tap to retry'
};

export default function App() {
  const [code, setCode] = useState(readCode);
  if (!code) return <Lock onUnlock={(c) => { saveCode(c); setCode(c); }} />;
  return <Jarvis code={code} onLock={() => { saveCode(''); setCode(''); }} />;
}

function Lock({ onUnlock }) {
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!val) return;
    setBusy(true);
    setErr('');
    try {
      await getSignedUrl(val);
      onUnlock(val);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="app idle">
      <header>
        <span className="dot" />
        <h1>J.A.R.V.I.S.</h1>
        <span className="tag">LOCKED</span>
      </header>
      <form className="lock" onSubmit={submit}>
        <p className="status">Identity check</p>
        <input
          type="password"
          inputMode="text"
          autoComplete="current-password"
          placeholder="Passcode"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          autoFocus
        />
        {err && <p className="err">{err}</p>}
        <button className="end" disabled={busy}>{busy ? 'Checking…' : 'Unlock'}</button>
      </form>
    </main>
  );
}

function Jarvis({ code, onLock }) {
  const [state, setState] = useState('idle');
  const [lines, setLines] = useState([]);
  const [error, setError] = useState('');
  const convo = useRef(null);
  const logRef = useRef(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [lines]);

  useEffect(() => () => convo.current?.endSession(), []);

  async function start() {
    setError('');
    setState('connecting');
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      convo.current = await Conversation.startSession({
        signedUrl: await getSignedUrl(code),
        connectionType: 'websocket',
        onConnect: () => setState('listening'),
        onDisconnect: () => {
          convo.current = null;
          setState((s) => (s === 'error' ? s : 'idle'));
        },
        onModeChange: ({ mode }) => setState(mode === 'speaking' ? 'speaking' : 'listening'),
        onMessage: ({ message, source }) => {
          if (!message) return;
          setLines((l) => [...l.slice(-30), { who: source === 'user' ? 'you' : 'jarvis', text: message }]);
        },
        onError: (msg) => {
          setError(typeof msg === 'string' ? msg : 'Connection error');
          setState('error');
        }
      });
    } catch (e) {
      if (e?.status === 401) return onLock();
      setError(e?.name === 'NotAllowedError' ? 'Microphone access is needed to talk to Jarvis.' : e?.message || 'Could not connect.');
      setState('error');
    }
  }

  async function stop() {
    await convo.current?.endSession();
    convo.current = null;
    setState('idle');
  }

  const live = state === 'listening' || state === 'speaking';
  const toggle = () => (live || state === 'connecting' ? stop() : start());

  return (
    <main className={`app ${state}`}>
      <header>
        <span className="dot" />
        <h1>J.A.R.V.I.S.</h1>
        <button className="tag" onClick={onLock} aria-label="Lock Jarvis">{live ? 'ONLINE' : 'LOCK'}</button>
      </header>

      <section className="stage">
        <button className="orb" onClick={toggle} aria-label={live ? 'End conversation' : 'Start talking to Jarvis'}>
          <span className="ring r1" />
          <span className="ring r2" />
          <span className="ring r3" />
          <span className="core" />
        </button>
        <p className="status">{LABELS[state]}</p>
        {error && <p className="err">{error}</p>}
      </section>

      <section className="log" ref={logRef} aria-live="polite">
        {lines.length === 0 ? (
          <p className="hint">Try: “Quiz me on the French Revolution” or “Help me plan my afternoon.”</p>
        ) : (
          lines.map((l, i) => (
            <p key={i} className={`line ${l.who}`}>
              <b>{l.who === 'you' ? 'You' : 'Jarvis'}</b>
              {l.text}
            </p>
          ))
        )}
      </section>

      <footer>
        <button className="end" onClick={toggle}>{live || state === 'connecting' ? 'End call' : 'Start call'}</button>
      </footer>
    </main>
  );
}
