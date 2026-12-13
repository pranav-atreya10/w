import { timingSafeEqual } from 'node:crypto';

export function toolAuthorized(req) {
  const want = process.env.JARVIS_TOOL_SECRET || '';
  const got = String(req.headers['x-jarvis-secret'] || '');
  if (!want || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
