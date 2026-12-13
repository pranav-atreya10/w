import { getVercelOidcToken } from '@vercel/oidc';
import { toolAuthorized } from './_lib/auth.js';

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!toolAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });

  const query = String(req.body?.query || '').slice(0, 500);
  if (!query) return res.status(400).json({ error: 'Missing query' });

  const today = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', dateStyle: 'full' });
  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken())}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'perplexity/sonar',
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content: `Today is ${today}. Search the web and answer for a voice assistant: the key facts in 3-5 short plain sentences, no markdown, no lists, no URLs. Include numbers and dates when they matter. Say if sources disagree or nothing reliable was found.`
        },
        { role: 'user', content: query }
      ]
    })
  });
  if (!r.ok) return res.status(502).json({ error: `Search failed (${r.status})` });
  const data = await r.json();
  const answer = data.choices?.[0]?.message?.content?.replace(/\[\d+\]/g, '').trim() || 'No answer found.';
  const sources = (data.citations || []).slice(0, 3).map((u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } });
  return res.status(200).json({ answer, sources });
}
