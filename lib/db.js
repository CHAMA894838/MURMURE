export function productionApproved() {
  return process.env.VERCEL_ENV !== 'production' || process.env.MURMURES_LAUNCH_APPROVED === 'true';
}
export function isConfigured() {
  const {SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, MURMURES_RATE_SECRET, OPENAI_API_KEY, MURMURES_CONTACT_EMAIL} = process.env;
  return Boolean(productionApproved() && SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && OPENAI_API_KEY &&
    MURMURES_RATE_SECRET?.length >= 32 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(MURMURES_CONTACT_EMAIL || ''));
}
export async function rpc(name, data = {}, fetcher=fetch) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error('db_unconfigured');
  const url = new URL(base);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co')) throw new Error('db_url_invalid');
  const headers = {apikey:key, 'Content-Type':'application/json'};
  if (!key.startsWith('sb_secret_')) headers.Authorization='Bearer '+key;
  const response = await fetcher(new URL('/rest/v1/rpc/'+name, url), {
    method:'POST', headers, body:JSON.stringify(data), signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('db_unavailable');
  return response.json();
}
