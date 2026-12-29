// Lecture symbolique des mots, jamais d'un individu. Pas d'appel IA externe.
const fold = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const cues = Object.freeze({
 eclaircie: /\b(?:joie|joyeux|joyeuse|heureux|heureuse|bonheur|gratitude|merci|sourire|souris|sourit|rire|ris|rayonne|lumineux|lumineuse|soleil)\b/g,
 brume: /\b(?:doute|doutes|douter|incertain|incertaine|hesite|hesitation|perdu|perdue|confusion|brouillard|questionnement|inconnu|inconnue|flou|floue)\b/g,
 pluie: /\b(?:triste|tristesse|pleure|pleurer|larmes|chagrin|peine|melancolie|solitude|manque|deuil|douleur|nostalgie)\b/g,
 souffle: /\b(?:espoir|esperance|esperer|elan|courage|renouveau|recommence|recommencer|liberte|libre|oser|avance|avancer|grandir|envol|renaissance)\b/g,
 accalmie: /\b(?:paix|calme|apaisement|apaise|apaisee|serein|sereine|serenite|repos|respire|respirer|ralentir|douceur|silence|tranquillite|souffler)\b/g
});
export const WEATHER_STATES = Object.freeze(['attente','eclaircie','brume','pluie','souffle','accalmie','changeant']);
export const publicWeather = state => WEATHER_STATES.includes(state) ? state : 'attente';
export function classifyTone(text){
 if(typeof text !== 'string') return null;
 const value=fold(text);
 // La négation, l'ironie et les phrases équivoques ne doivent pas être forcées.
 if(/\b(?:pas|jamais|plus|aucun|aucune|ni|sans|ironie|sarcasme)\b/.test(value)) return null;
 const scores=Object.entries(cues).map(([state,re])=>({state,n:new Set(value.match(re)||[]).size})).sort((a,b)=>b.n-a.n);
 return scores[0].n>0 && scores[0].n>scores[1].n ? scores[0].state : null;
}
