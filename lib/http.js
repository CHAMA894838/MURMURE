import {createHmac} from 'node:crypto';
export function reply(res, status, data) {
  res.statusCode=status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.end(JSON.stringify(data));
}
export function jsonBody(req) {
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) throw new Error('bad_request');
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
  if (Buffer.byteLength(raw,'utf8') > 8192) throw new Error('payload_too_large');
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('bad_request');
  return body;
}
export function sameOrigin(req) {
  const origin=req.headers.origin;
  const host=req.headers.host;
  if (!origin) return true;
  try {return new URL(origin).host === host && ['http:','https:'].includes(new URL(origin).protocol);}
  catch {return false;}
}
export function visitorKey(req) {
  const secret=process.env.MURMURES_RATE_SECRET;
  if (!secret || secret.length<32) throw new Error('rate_unconfigured');
  // Sur Vercel, cet en-tête est établi par la plateforme ; ne pas accepter
  // un X-Forwarded-For arbitraire fourni directement par un visiteur.
  const ip=(process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress);
  const address=String(ip || 'unknown').split(',')[0].trim();
  return createHmac('sha256',secret).update(address).digest('hex');
}
export const isUUID = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function cursorFor(row) {
  return Buffer.from(JSON.stringify([row.created_at,row.id])).toString('base64url');
}
export function parseCursor(value) {
  if (!value) return [null,null];
  if (typeof value !== 'string' || value.length>180) throw new Error('bad_cursor');
  let parts;
  try {parts=JSON.parse(Buffer.from(value,'base64url').toString('utf8'));}catch {throw new Error('bad_cursor');}
  if (!Array.isArray(parts) || parts.length!==2 || typeof parts[0]!=='string' || !Number.isFinite(Date.parse(parts[0])) || !isUUID(parts[1])) throw new Error('bad_cursor');
  return parts;
}
