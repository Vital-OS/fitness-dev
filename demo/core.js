// Demo-only replacement for src/lib/db/local/core.js.
// Existing local DB adapters and Session components remain unchanged.
// No API transport, no production auth, no mutation outside this fixture.
import { localToday } from '../src/lib/db/shared/utils.js';
export { localToday };
const clone = value => JSON.parse(JSON.stringify(value));
const store = new Map();
const yesterday = new Date();
yesterday.setDate(yesterday.getDate()-1);
const priorDate = [yesterday.getFullYear(),String(yesterday.getMonth()+1).padStart(2,'0'),String(yesterday.getDate()).padStart(2,'0')].join('-');
export const exampleExercise = {
  id:'yuhonas_barbell_bench_press_-_medium_grip',
  name:'Barbell Bench Press - Medium Grip', source:'yuhonas',
  primaryMuscles:['chest'],secondaryMuscles:['shoulders','triceps'],
  setsArray:Array.from({length:3},()=>({reps:'8',weight:'50',setType:'normal',rir:''})),
  note:'',slotId:null,
};
const key = (date,id) => JSON.stringify([date,id||null]);
function seed(){store.clear();store.set(key(priorDate,null),{date:priorDate,id:null,block:'Push',sessionMode:'strength',effort:5,exercises:[clone(exampleExercise)],slots:[],notes:'Synthetische Beispiel-Einheit'});}
seed();
export function resetDemo(){seed();}
const all = () => [...store.values()].sort((a,b)=>b.date.localeCompare(a.date)).map(clone);
const url = path => new URL(path,'https://fitness-demo.invalid/');
const parse = path => {const u=url(path);return {p:u.pathname,date:u.searchParams.get('date')||localToday(),id:u.searchParams.get('id'),u};};
export const api = {
  async get(path){
    const {p,date,id,u}=parse(path);
    if(p==='/session')return {data:clone(store.get(key(date,id))||null)};
    if(p==='/sessions')return {sessions:all().filter(s=>s.date===date)};
    if(p==='/session/history')return {sessions:all().slice(0,Number(u.searchParams.get('limit'))||60)};
    // Original local/kb.js merges these empty backend results with the actual Yuhonas device mirror.
    if(p==='/fitness/search')return {ok:true,results:[],suggestions:[]};
    if(p==='/fitness/exercises/all')return {exercises:[]};
    if(p==='/plan/today')return {suggestion:null};
    if(p.includes('/macrocycles/'))return {macrocycles:[]};
    if(p==='/fitness/config')return {};
    if(p==='/fitness/body')return {entries:[]};
    if(p==='/routines'||p==='/workouts')return {routines:[],workouts:[]};
    if(p.startsWith('/exercise/'))return {lesson:null};
    return {};
  },
  async post(path,data){
    const {p,date,id}=parse(path);
    if(p==='/session'){store.set(key(date,id),clone({...data,date,id:id||null}));return {ok:true,id:id||null};}
    // Enrichment requests are deliberately not sent or queued for real.
    if(p==='/fitness/inbox/queue')return {ok:false,demo:true};
    throw Error('In der Demo nicht verfügbar: '+p);
  },
  async delete(path){const {p,date,id}=parse(path);if(p==='/session'){store.delete(key(date,id));return {ok:true};}throw Error('In der Demo nicht verfügbar: '+p);},
  async put(){throw Error('In der Demo nicht verfügbar');},
  async patch(){throw Error('In der Demo nicht verfügbar');},
};
export const getUid=()=> 'fitness-product-demo';
export const isLocalMode=()=>true;
export const getIdToken=async()=>null;
const user={uid:getUid(),displayName:'Demo',email:null,photoURL:null};
export function watchAuth(callback){callback?.(user);return ()=>{};}
export const signIn=async()=>({ok:false,demo:true});
export const signInEmail=signIn;
export const signUpEmail=signIn;
export const signOut=signIn;
export const auth={currentUser:user,authStateReady:async()=>{}};
export const db=null;
