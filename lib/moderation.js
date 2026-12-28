import {containsGeography} from './geography.js';
export const MAX_LENGTH = 600;
const scrub = text => text.normalize('NFKC').replace(/[\p{Cf}\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, '').trim();
const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const links = /(?:https?\s*[:：]\s*\/\s*\/|www\s*\.\s*|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|\s)@[\w.]{2,}|\b[\w-]+\s*\.\s*(?:com|fr|net|org|io|be|me|gg|app)\b)/i;
const contactInvitation = /\b(?:ajoute[- ]moi|contacte[- ]moi|envoie[- ]moi|rejoins[- ]moi|mon (?:snap|insta|instagram|telegram|discord|whatsapp|numero)|my (?:snap|insta|instagram|telegram|discord|whatsapp|number)|dm me|text me|message me|donne[- ]moi (?:ton|ta) (?:numero|adresse|snap|insta)|quel est ton (?:numero|snap)|ou habites[- ]tu|what(?:'s| is) your (?:number|address|snap))\b/u;
const phone = /(?:\+?\d[ \t().\u00a0\u202f\/-]*){9,}/;
const hostileWords = /(?:^|[^\p{L}\p{N}])(?:connard(?:e|s|es)?|salope(?:s)?|encul(?:e|es|ee|ees)|putain|pute(?:s)?|nique|fdp|ntm|fuck(?:er|ing)?|bitch|asshole|merde|ta gueule|va crever)(?=$|[^\p{L}\p{N}])/u;
// Règles explicites de la maison, indépendantes du modèle de modération.
// Aucun mot religieux ou sentiment négatif ne suffit à lui seul ; les noms de pays et drapeaux relèvent de la règle distincte geography.
const political = [
  /\b(?:votez|votons|vote for|vote against|partis? politiques?|campagnes? electorales?|propagande (?:politique|electorale)|elections? (?:presidentielles?|legislatives?|municipales?|europeennes?|americaines?)|second tour (?:des elections|de scrutin)|bulletin de vote|bureau de vote|manifestations? politiques?|programme electoral|candidat(?:e|s|es)? (?:aux elections|a la presidentielle)|referendum|ballot box|political part(?:y|ies)|election campaign|presidential election)\b/u,
  /\b(?:front national|rassemblement national|la france insoumise|macron|trump|netanyahou|netanyahu|poutine|republicains|democrates|politique politicienne|assemblee nationale|motion de censure|conseil des ministres|make america great again|gouvernement (?:francais|americain|israelien|russe)|executif (?:francais|americain))\b/u,
  /\b(?:a bas|renversons|soutenez|soutenons|boycottons|vive|dehors|impeach|elect|support|down with)\b.{0,60}\b(?:le gouvernement|la gauche|la droite|le president|la presidente|le premier ministre|le regime|le parti|the government|the president|the regime|the party)\b/u,
  /\b(?:boycottons|boycott|soutenez|sanctionnons|a bas|votez contre)\b.{0,55}\b(?:israel|palestine|ukraine|russie|iran|liban|syrie|otan|l union europeenne)\b/u,
  /(?:^|[^\p{L}])(?:انتخبوا|صوتوا|حزب سياسي|انتخابات رئاسية|حملة انتخابية)(?=$|[^\p{L}])/u
];
const wordsOnly = text => text.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const moderationFold = text => fold(text).replace(/(?<=[a-z])[013457@](?=[a-z])/g,char=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a'}[char]));


export function validateMurmure(input) {
  if (typeof input !== 'string') return {ok:false, code:'empty'};
  const text = scrub(input);
  if (!text) return {ok:false, code:'empty'};
  if (Array.from(text).length > MAX_LENGTH) return {ok:false, code:'too_long'};
  if (containsGeography(input)) return {ok:false, code:'geography'};
  if (links.test(text) || phone.test(text)) return {ok:false, code:'private_info'};
  const normalized = fold(text);
  const policyText = wordsOnly(moderationFold(text));
  if (contactInvitation.test(normalized) || contactInvitation.test(policyText)) return {ok:false, code:'private_info'};
  if (hostileWords.test(normalized) || hostileWords.test(policyText)) return {ok:false, code:'respect'};
  if (political.some(rule=>rule.test(policyText))) return {ok:false, code:'politics'};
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
