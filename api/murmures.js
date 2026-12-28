import {rpc, isConfigured, productionApproved} from '../lib/db.js';
import {reply, jsonBody, sameOrigin, visitorKey, isUUID, cursorFor, parseCursor} from '../lib/http.js';
import {validateMurmure, checkModeration} from '../lib/moderation.js';
import {containsGeography} from '../lib/geography.js';
import {classifyTone, publicWeather} from '../lib/weather.js';

const pageSize=30;
const visible = row => ({id:row.id,text:row.body,expiresAt:row.expires_at});
const messages = {
  empty:'Écris quelques mots avant de les déposer.',
  too_long:'600 caractères maximum, pour laisser de la place au silence.',
  private_info:'Retire les liens, coordonnées et informations permettant de te contacter.',
  geography:'Les drapeaux et les noms de pays ne sont pas autorisés ici. Reformule ton murmure sans les mentionner.',
  politics:'Ce mur est un espace sans débat politique. Tu peux déposer une pensée personnelle.',
  respect:'Ce murmure ne peut pas être publié tel quel. Reformule-le sans insultes ni contenu dangereux.',
  support:'Ce murmure ne peut pas être rendu public. Si tu es en danger, contacte les secours ou une personne de confiance. Tu mérites du soutien.'
};
export default async function handler(req,res) {
  try {
    const query=new URL(req.url,'http://localhost').searchParams;
    if(req.method==='GET'){
      const mode=query.get('mode');
      if(mode==='config'){
        const contact=productionApproved() ? (process.env.MURMURES_CONTACT_EMAIL || '') : '';
        const accepting=isConfigured() && (await rpc('murmures_accepting').catch(()=>false))===true;
        return reply(res,200,{accepting,contact:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)?contact:null});
      }
      if(mode==='weather'){
        return reply(res,200,{weather:publicWeather(await rpc('murmures_weather'))});
      }
      if(mode==='random'){
        const exclude=query.get('exclude');
        if(exclude && !isUUID(exclude)) return reply(res,400,{error:'Demande invalide.'});
        const rows=await rpc('murmures_random',{p_exclude:exclude || null});
        let row=rows[0];
        if(row && containsGeography(row.body)){
          // Anciennes publications : masquer celles qui ne respectent plus la règle.
          // Un chargement de secours préserve la lecture lorsqu'un ancien texte est tiré.
          const candidates=(await rpc('murmures_page',{p_before:null,p_before_id:null,p_limit:101})).filter(item=>!containsGeography(item.body));
          const alternatives=candidates.filter(item=>item.id!==exclude);
          const eligible=alternatives.length?alternatives:candidates;
          row=eligible[Math.floor(Math.random()*eligible.length)];
        }
        return reply(res,200,{murmure:row?visible(row):null,now:new Date().toISOString()});
      }
      const [before,id]=parseCursor(query.get('cursor'));
      const rows=await rpc('murmures_page',{p_before:before,p_before_id:id,p_limit:pageSize+1});
      const selected=rows.slice(0,pageSize);
      return reply(res,200,{murmures:selected.filter(row=>!containsGeography(row.body)).map(visible),cursor:rows.length>pageSize?cursorFor(selected.at(-1)):null,now:new Date().toISOString()});
    }
    if(req.method!=='POST'){
      res.setHeader('Allow','GET, POST');
      return reply(res,405,{error:'Méthode non autorisée.'});
    }
    if(!sameOrigin(req)) return reply(res,403,{error:'Demande non autorisée.'});
    const body=jsonBody(req);
    if(body.action==='report'){
      if(!isUUID(body.id)) return reply(res,400,{error:'Murmure inconnu.'});
      const hash=visitorKey(req);
      if(!await rpc('murmures_allow',{p_hash:hash,p_action:'report'})) return reply(res,429,{error:'Merci de patienter avant un nouveau signalement.'});
      if(!await rpc('murmures_report',{p_id:body.id,p_hash:hash})) return reply(res,404,{error:'Ce murmure n’est plus disponible.'});
      return reply(res,200,{ok:true});
    }
    if(!isConfigured()) return reply(res,503,{error:'Les dépôts sont momentanément indisponibles. Tes mots restent ici, sans être envoyés.'});
    const local=validateMurmure(body.text);
    if(!local.ok) return reply(res,422,{error:messages[local.code]});
    if(!await rpc('murmures_accepting')) return reply(res,503,{error:'Les dépôts sont en pause. Tu peux toujours lire les murmures.'});
    const hash=visitorKey(req);
    if(!await rpc('murmures_allow',{p_hash:hash,p_action:'write'})) return reply(res,429,{error:'Laisse un peu de temps entre tes murmures.'});
    const moderation=await checkModeration(local.text);
    if(!moderation.ok) return reply(res,422,{error:messages[moderation.code]});
    await rpc('murmures_insert_v2',{p_body:local.text,p_tone:classifyTone(local.text)});
    return reply(res,201,{ok:true});
  }catch(error){
    if(['bad_request','bad_cursor','payload_too_large'].includes(error?.message)||error instanceof SyntaxError) return reply(res,400,{error:'Demande invalide.'});
    // Aucun contenu utilisateur, aucune clé, aucune adresse IP dans les logs applicatifs.
    return reply(res,503,{error:'Murmures prend un instant de pause. Réessaie dans un moment.'});
  }
}
