import { timingSafeEqual } from 'node:crypto';

const AGENT_ID = 'agent_1301m9qn6wbyeejaw5zckfyam09x';

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const passcode = process.env.JARVIS_PASSCODE;
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!passcode || !apiKey) return res.status(500).json({ error: 'Server is not set up yet.' });

  const code = req.body?.code ?? '';
  if (!same(code, passcode)) {
    await new Promise((r) => setTimeout(r, 800));
    return res.status(401).json({ error: 'Wrong passcode.' });
  }

  const r = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${AGENT_ID}`,
    { headers: { 'xi-api-key': apiKey } }
  );
  if (!r.ok) return res.status(502).json({ error: 'Could not reach Jarvis.' });
  const { signed_url } = await r.json();
  return res.status(200).json({ signedUrl: signed_url });
}
