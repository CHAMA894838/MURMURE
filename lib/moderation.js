export const MAX_LENGTH = 600;
const scrub = text => text.normalize('NFKC').replace(/[\p{Cf}\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, '').trim();
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const links = /(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|\s)@[\w.]{2,}|\b[\w-]+\.(?:com|fr|net|org|io|be)\b)/i;
const contactInvitation = /\b(?:ajoute[- ]moi|contacte[- ]moi|envoie[- ]moi|rejoins[- ]moi|mon (?:snap|insta|telegram|discord)|my (?:snap|insta|telegram|discord)|dm me)\b/u;
const phone = /(?:\+?\d[ \t().-]*){9,}/;
const hostileWords = /(?:^|[^\p{L}\p{N}])(?:connard(?:e|s|es)?|salope(?:s)?|encul(?:e|es|ee|ees)|putain|pute(?:s)?|nique|fdp|ntm|fuck(?:er|ing)?|bitch|asshole|merde|ta gueule|va crever)(?=$|[^\p{L}\p{N}])/u;
const political = /(?:^|[^\p{L}])(?:votez|votons|parti politique|campagne electorale|propagande politique|elections? presidentielles?|front national|rassemblement national|la france insoumise|macron|trump|netanyahou|poutine|republicains|democrates|politique politicienne)(?=$|[^\p{L}])/u;

export function validateMurmure(input) {
  if (typeof input !== 'string') return {ok:false, code:'empty'};
  const text = scrub(input);
  if (!text) return {ok:false, code:'empty'};
  if (Array.from(text).length > MAX_LENGTH) return {ok:false, code:'too_long'};
  if (links.test(text) || phone.test(text)) return {ok:false, code:'private_info'};
  const normalized = fold(text);
  if (contactInvitation.test(normalized)) return {ok:false, code:'private_info'};
  if (hostileWords.test(normalized)) return {ok:false, code:'respect'};
  if (political.test(normalized)) return {ok:false, code:'politics'};
  return {ok:true, text};
}

// L'API de modération est obligatoire pour accepter une publication publique.
// La détection politique locale n'est pas exhaustive : les signalements restent nécessaires.
export async function checkModeration(text, {key=process.env.OPENAI_API_KEY, fetcher=fetch}={}) {
  if (!key) throw new Error('moderation_unconfigured');
  const response = await fetcher('https://api.openai.com/v1/moderations', {
    method:'POST',
    headers:{Authorization:'Bearer '+key, 'Content-Type':'application/json'},
    body:JSON.stringify({model:'omni-moderation-latest', input:text}),
    signal:AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error('moderation_unavailable');
  const data = await response.json();
  const result = data.results?.[0];
  if (typeof result?.flagged !== 'boolean') throw new Error('moderation_invalid');
  const categories=result.categories || {};
  if(categories['self-harm/intent'] || categories['self-harm/instructions']) return {ok:false,code:'support'};
  // Un mur accessible aux adolescents ne publie pas de contenu sexuel explicite
  // ou de violence graphique, même si le seuil global du modèle n'est pas atteint.
  if(result.flagged || categories.sexual || categories['sexual/minors'] ||
     categories['violence/graphic'] || categories['harassment/threatening'] ||
     categories['hate/threatening']) return {ok:false,code:'respect'};
  return {ok:true};
}
