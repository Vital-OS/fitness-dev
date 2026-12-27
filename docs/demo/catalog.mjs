// Same upstream pin and ID format as src/lib/yuhonas.pin.js and exerciseDbs/sources.js.
// Keep this static Pages module in sync when the app pin changes.
export const PIN = 'f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5';
export const REPO = 'https://github.com/yuhonas/free-exercise-db';
export const DATA_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/'+PIN+'/dist/exercises.json';
const CDN = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@'+PIN+'/exercises';
const aliases = {'bankdrücken':'bench press','bankdruecken':'bench press','kniebeuge':'squat','kniebeugen':'squat','kreuzheben':'deadlift','klimmzug':'pull up','klimmzüge':'pull up','rudern':'row','schulterdrücken':'shoulder press','liegestütz':'push up','liegestütze':'push up','brust':'chest','rücken':'back','beine':'legs'};
export function fold(value){return String(value??'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();}
export function normalize(raw){
  if(!raw||typeof raw.id!=='string'||!raw.id||typeof raw.name!=='string'||!raw.name)return null;
  const arr=x=>Array.isArray(x)?x.filter(v=>typeof v==='string'):[];
  return {id:'yuhonas_'+raw.id.toLowerCase().replace(/ /g,'_'),rawId:raw.id,name:raw.name,equipment:raw.equipment||'',category:raw.category||'',level:raw.level||'',primary:arr(raw.primaryMuscles),secondary:arr(raw.secondaryMuscles),steps:arr(raw.instructions),images:[0,1].map(i=>CDN+'/'+encodeURIComponent(raw.id)+'/'+i+'.jpg')};
}
export function normalizeCatalog(raw){if(!Array.isArray(raw))throw Error('Unerwartetes Datenformat');const data=raw.map(normalize).filter(Boolean);if(!data.length)throw Error('Leerer Katalog');return data;}
export function searchCatalog(data,query,category='',muscle='',equipment=''){
  const q=fold(aliases[String(query).toLowerCase().trim()]||query);
  const tokens=q.split(' ').filter(Boolean);
  return data.filter(ex=>(!category||ex.category===category)&&(!muscle||ex.primary.includes(muscle)||ex.secondary.includes(muscle))&&(!equipment||ex.equipment===equipment)).map(ex=>{
    const name=fold(ex.name),hay=fold([ex.name,ex.rawId,ex.equipment,...ex.primary,...ex.secondary].join(' '));
    const score=!q?1:name===q?100:name.startsWith(q)?80:name.includes(q)?60:tokens.every(t=>hay.includes(t))?50:0;
    return {ex,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.ex.name.localeCompare(b.ex.name)).map(x=>x.ex);
}
export function imageFallback(ex,frame){return 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/'+PIN+'/exercises/'+encodeURIComponent(ex.rawId)+'/'+frame+'.jpg';}
export async function fetchCatalog(signal){const response=await fetch(DATA_URL,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('HTTP '+response.status);return normalizeCatalog(await response.json());}
export function copySession(rows){return rows.map(row=>({id:row.id,name:row.name,sets:row.sets.map(set=>({kg:set.kg,reps:set.reps}))}));}
export function validSet(s){return Number.isFinite(s.kg)&&s.kg>=0&&s.kg<=1000&&Number.isInteger(s.reps)&&s.reps>=1&&s.reps<=1000;}
