import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import Session from '../src/views/Session/index.jsx';
import { UserProvider } from '../src/contexts/UserContext.jsx';
import { SettingsProvider } from '../src/contexts/SettingsContext.jsx';
import { downloadMirror } from '../src/lib/exerciseDbs/mirror.js';
import { getMirrorExercise } from '../src/lib/exerciseDbs/search.js';
import { setSessionRuntimeScope } from '../src/lib/sessionRuntimeStore.js';
import { localToday, exampleExercise, resetDemo } from './core.js';
import '../src/styles.css';

setSessionRuntimeScope('fitness-product-demo');
function Demo(){
  const [status,setStatus]=useState('loading');
  const [count,setCount]=useState(0);
  const [draft,setDraft]=useState(null);
  const [revision,setRevision]=useState(0);
  const [detail,setDetail]=useState(null);
  const [subTab,setSubTab]=useState('today');
  const [date,setDate]=useState(localToday());
  async function load(){
    setStatus('loading');
    try{const meta=await downloadMirror('yuhonas');setCount(meta.count);setStatus('ready');}
    catch{setStatus('error');}
  }
  useEffect(()=>{load();},[]);
  function loadExample(){setDate(localToday());setSubTab('today');setDraft({block:'Push',exercises:[structuredClone(exampleExercise)]});setRevision(v=>v+1);}
  function reset(){
    // Reload resets the in-memory API; only this demo's pending drafts are cleared.
    resetDemo();
    try{localStorage.removeItem('fitness-session-runtime-v1::fitness-product-demo');sessionStorage.removeItem('fitness-pending-session-id');}catch{}
    location.reload();
  }
  async function inspect(ex){
    const record=await getMirrorExercise(ex.id||ex.exercise_id).catch(()=>null);
    setDetail(record||{name:ex.name,primary_muscles:ex.primaryMuscles||[],secondary_muscles:ex.secondaryMuscles||[]});
  }
  return <div className="min-h-screen bg-fit-bg text-fit-ink">
    <header className="mx-auto max-w-3xl px-4 py-4 border-b border-fit-line">
      <a href="../index.html" className="text-fit-accent">← Fitness Demo</a>
      <h1 className="text-2xl font-bold mt-2">Fitness Centre · Session</h1>
      <p className="text-sm text-fit-muted">Originaler Session-Tab. Beispieldaten, keine Cloud-Speicherung, kein Login. Öffentliche Übungsdaten von yuhonas.</p>
      <p role="status" className="text-sm mt-2">{status==='ready'?count+' Übungen aus GitHub geladen':status==='loading'?'Übungsdatenbank wird geladen …':'Übungsdatenbank nicht erreichbar.'}</p>
      {status==='error'&&<button className="border rounded-lg px-3 py-2" onClick={load}>Erneut laden</button>}
      <div className="flex flex-wrap gap-2 mt-3">
        <button className="border border-fit-line rounded-lg px-3 py-2" onClick={loadExample}>Beispiel übernehmen</button>
        <button className="border border-fit-line rounded-lg px-3 py-2" onClick={()=>setSubTab('today')}>Session</button>
        <button className="border border-fit-line rounded-lg px-3 py-2" onClick={()=>setSubTab('logbuch')}>Logbuch</button>
        <button className="border border-fit-line rounded-lg px-3 py-2" onClick={reset}>Demo zurücksetzen</button>
      </div>
    </header>
    <main className="mx-auto max-w-3xl px-2 py-3">
      <Session key={revision} initialDate={date} initialDraft={draft} subTab={subTab} shell={false}
        onDateChange={setDate} onSubNav={tab=>{if(['today','history','logbuch'].includes(tab))setSubTab(tab);}}
        onOpenSession={(nextDate,nextDraft)=>{setDate(nextDate);setDraft(nextDraft||null);setSubTab('today');setRevision(v=>v+1);}}
        onInspectExercise={inspect}/>
    </main>
    {detail&&<div role="dialog" aria-modal="true" aria-label={detail.name} className="fixed inset-0 z-[300] bg-fit-bg/95 overflow-y-auto p-5"><div className="max-w-xl mx-auto">
      <button onClick={()=>setDetail(null)} className="border rounded-lg px-3 py-2">Schließen</button><h2 className="text-xl font-bold mt-4">{detail.name}</h2>
      <div className="grid grid-cols-2 gap-2 mt-4">{(detail.images||[]).map((src,i)=><img key={src} src={src} alt={detail.name+' · Position '+(i+1)} referrerPolicy="no-referrer" className="rounded-lg w-full bg-white" />)}</div>
      <p className="mt-4">Primär: {(detail.primary_muscles||[]).join(', ')||'—'}</p><p>Sekundär: {(detail.secondary_muscles||[]).join(', ')||'—'}</p>
      <ol className="list-decimal pl-5 mt-3 space-y-2">{(detail.coaching_notes||[]).map((step,i)=><li key={i}>{step}</li>)}</ol>
      <a className="text-fit-accent" href="https://github.com/yuhonas/free-exercise-db">Quelle: Free Exercise DB</a>
    </div></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<UserProvider><SettingsProvider><Demo/></SettingsProvider></UserProvider>);
