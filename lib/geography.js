// Règle éditoriale de MURMURES, indépendante de la modération distante.
// Liste ISO 3166-1 (249 codes), noms localisés par ICU/CLDR via Intl.DisplayNames.
// Les noms de pays/territoires sont interdits même dans une phrase non politique.
export const regionCodes = Object.freeze(`AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK`.split(' '));
const locales = ['fr','en','ar'];
const normalize = text => text.normalize('NFKC').replace(/[\p{Cf}\u0640]/gu,'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/(?<=[a-z])[013457@](?=[a-z])/g,char=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a'}[char])).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const countries = new Set();
function add(name){
  if(typeof name!=='string')return;
  const normalized=normalize(name);
  if(normalized.length<3)return;
  countries.add(normalized);
  // En arabe, les conjonctions et certaines prépositions s'attachent au nom.
  if(/^\p{Script=Arabic}/u.test(normalized)){
    for(const prefix of ['و','ب','وب','ف','ل','ول']) countries.add(prefix+normalized);
  }
}
for(const locale of locales){
  const names=new Intl.DisplayNames(locale,{type:'region',fallback:'none'});
  for(const code of regionCodes){
    const name=names.of(code);
    add(name);
    // Les variantes entre parenthèses sont également utilisées seules (ex. Birmanie).
    if(name?.includes('(')){
      add(name.split('(')[0]);
      for(const match of name.matchAll(/\(([^)]+)\)/g))add(match[1]);
    }
  }
}
// Autres dénominations usuelles et historiques, formes courtes et pays constitutifs.
for(const name of ['Congo','Kongo','Congo Kinshasa','Congo Brazzaville','Corée','Korea','Sud Corée','Nord Corée','Palestine','Filastin','فلسطين','الكونغو','كونغو','كوريا','كوريا شمالية','كوريا جنوبية','Saudi Arabia','Arabie','السعودية','إمارات','الإمارات','الامارات العربية المتحدة','أمريكا','امريكا','انجلترا','انغلترا','بريطانيا','المملكة المتحدة','هولندا','المانيا','ألمانيا','اسبانيا','إسبانيا','المغرب','مغريب','سوريا','سورية','البحرين','موريتانيا','الموريتانيا','ماروك','Maroc','Marokko','Morocco','Marruecos','الجزائر','Algérie','Algeria','Argelia','تونس','Tunisie','Tunisia','Túnez','France','Francia','Frankreich','فرنسا','Allemagne','Germany','Deutschland','Alemania','Espagne','Spain','España','Italia','Italie','Belgique','België','Belgica','Nederland','Hollande','Holland','Suisse','Switzerland','Schweiz','Suiza','Sweden','Schweden','Suecia','Sverige','Norway','Norwegen','Norge','Noruega','Denmark','Danmark','Dänemark','Finland','Finnland','Suomi','Angleterre','England','Écosse','Scotland','Pays de Galles','Wales','Irlande du Nord','Northern Ireland','Grande Bretagne','Great Britain','Britain','America','Amérique','United States of America','Etats Unis d Amerique','États Unis','United Kingdom','Czech Republic','République tchèque','République démocratique du Congo','Democratic Republic of the Congo','République du Congo','Republic of the Congo','Vatican','Birmanie','Burma','Swaziland','Timor oriental','East Timor','Macédoine','Macedonia','Turkey','Turquie','Türkiye','Turquia','Turquía','Cabo Verde','São Tomé','Sao Tome','Cote d Ivoire','Ivory Coast','Emirats','Emirates','Arabie Saoudite','Indonésie','Indonesia','Brasil','Brazil','Argentine','Argentina','Mexico','México','Russie','Russia','Rusia','Россия','Украина','Китай','中国','中华人民共和国','日本','韩国','대한민국','朝鲜','北朝鮮','Taiwan','台湾','台灣','香港','ישראל','פלסטין','فلسطين','إسرائيل','اسرائيل','الولايات المتحدة الأمريكية'])add(name);
const maxWords=Math.max(...Array.from(countries,s=>s.split(' ').length));
const flags = /[\p{Regional_Indicator}\u2690\u2691\u{1F38C}\u{1F3C1}\u{1F3F3}\u{1F3F4}\u{1F6A9}\u{E0061}-\u{E007F}]/u;
const flagAlias = /:flag[_-][a-z]{2,}(?:[_-][a-z]+)*:/i;
// Pas de code ISO à deux lettres en minuscules : beaucoup sont des mots ordinaires.
const abbreviations = /(?:^|[^\p{L}\p{N}])(?:U\.?S\.?A\.?|U\.?S\.?|U\.?K\.?|U\.?A\.?E\.?|R\.?D\.?C\.?)(?=$|[^\p{L}\p{N}])/u;
export function containsGeography(text){
  if(typeof text!=='string')return false;
  if(flags.test(text)||flagAlias.test(text)||abbreviations.test(text.normalize('NFKC').replace(/\p{Cf}/gu,'')))return true;
  const words=normalize(text).split(' ');
  // Recherche sur mots entiers, pas sur les sous-chaînes, afin de préserver les mots ordinaires.
  for(let i=0;i<words.length;i++){
    let candidate='';
    for(let j=i;j<words.length&&j<i+maxWords;j++){
      candidate+= (j===i?'':' ')+words[j];
      if(countries.has(candidate))return true;
    }
    // Lettres isolées séparées par des points, des espaces ou d'autres signes.
    if(words[i].length===1){
      let joined='';
      for(let j=i;j<words.length&&words[j].length===1&&j<i+32;j++){
        joined+=words[j];
        if(countries.has(joined))return true;
      }
    }
  }
  return false;
}
