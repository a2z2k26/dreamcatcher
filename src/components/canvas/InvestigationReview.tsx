'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ArrowDownToLine, ArrowRight, Bookmark, Check, Compass, FileText, Link, Pause, Play, X } from 'lucide-react';
import { exportExploration, skills, startRun, type Clip, type Exploration, type Skill } from '@/lib/exploration';

type Props={data:Exploration;setData:Dispatch<SetStateAction<Exploration>>;onClose:()=>void;onClip:(clip:Clip)=>void;onPath:(path:string)=>void};
const views=['Returns','Compare','Sources','Decisions','Run setup'] as const;
type View=typeof views[number];
function safeUrl(value:string){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:null;}catch{return null;}}

export function InvestigationReview({data,setData,onClose,onClip,onPath}:Props){
  const [view,setView]=useState<View>('Returns'),[filter,setFilter]=useState('unread');
  const [chosen,setChosen]=useState<string[]>([]),[action,setAction]=useState<'stay'|'borrow'|'redirect'>('borrow');
  const [rationale,setRationale]=useState(''),[target,setTarget]=useState(data.turns.filter(t=>t.path==='main').at(-1)?.id||'');
  const [title,setTitle]=useState(''),[url,setUrl]=useState(''),[excerpt,setExcerpt]=useState(''),[message,setMessage]=useState('');
  const [clipId,setClipId]=useState(data.clips[0]?.id||''),[skill,setSkill]=useState<Skill>('archive');
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;root.current?.focus();
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('keydown',escape);previous?.focus();};
  },[onClose]);
  const completed=data.clips.filter(c=>c.result);
  const compared=completed.filter(c=>chosen.includes(c.id));
  const results=data.clips.filter(c=>filter==='all'||filter==='running'&&['running','paused'].includes(c.status)||c.result?.disposition===filter);
  function decide(){
    if(!compared.length||!rationale.trim()||!target)return;
    const id=crypto.randomUUID(),text=rationale.trim(),path=action==='redirect'?crypto.randomUUID():'main';
    setData(d=>({...d,decisions:[...(d.decisions||[]),{id,clipIds:compared.map(c=>c.id),action,rationale:text,targetId:target,timestamp:Date.now()}],
      clips:d.clips.map(c=>chosen.includes(c.id)&&c.result?{...c,result:{...c.result,disposition:action==='stay'?'deferred':'kept'}}:c),
      turns:action==='stay'?d.turns:[...d.turns,{id,role:'note',text,path,sourceId:compared[0].result?.sourceId}]}));
    setRationale('');setMessage('Decision recorded. Original conversation preserved.');setView('Decisions');
    if(action==='redirect')onPath(path);
  }
  function addSource(){
    const address=safeUrl(url);
    if(!address||!title.trim()||!excerpt.trim()){setMessage('Add a title, an HTTP(S) source URL, and an excerpt.');return;}
    setData(d=>({...d,sources:[...d.sources,{id:crypto.randomUUID(),title:title.trim(),url:address,excerpt:excerpt.trim(),origin:'User supplied · unverified'}]}));
    setTitle('');setUrl('');setExcerpt('');setMessage('Source saved locally. No page was fetched or analyzed.');
  }
  function download(){
    const object=URL.createObjectURL(new Blob([exportExploration(data)],{type:'text/markdown'}));
    const a=document.createElement('a');a.href=object;a.download='dreamcatcher-investigation.md';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000);
    setMessage('Export includes passages, sources, caveats, and decisions.');
  }
  return <section className="review-surface" ref={root} tabIndex={-1} aria-label="Investigation review">
    <header><div><span>INVESTIGATIONS / LOCAL REPLAY</span><h2>Bring it back to the work.</h2></div><button aria-label="Close review" title="Close review" onClick={onClose}><X size={18}/></button></header>
    <nav aria-label="Investigation views">{views.map(v=><button key={v} aria-pressed={view===v} onClick={()=>{setView(v);setMessage('');}}>{v}{v==='Returns'&&<small>{completed.filter(c=>c.result?.disposition==='unread').length}</small>}</button>)}</nav>
    <div className="review-body">
    {view==='Returns'&&<>
      <div className="review-toolbar"><h3>What changed</h3><select aria-label="Return filter" value={filter} onChange={e=>setFilter(e.target.value)}>{[['unread','Unread'],['running','In progress'],['deferred','Later'],['kept','Kept'],['dismissed','Dismissed'],['all','All investigations']].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></div>
      {!results.length&&<div className="review-empty"><Compass/><h3>{filter==='unread'?'Nothing asking for your attention.':'No investigations in this view.'}</h3><p>Your main path is unchanged.</p><button onClick={()=>setFilter('all')}>View all investigations</button></div>}
      {results.map(c=><article className="return-item" key={c.id}><span>{c.turns.length} TURNS · {c.status.toUpperCase()} · {c.automatic?'AUTOMATIC':'MANUAL'}</span><h3>{c.result?.title||c.title}</h3><p>{c.result?.inference||skills[c.skill].question}</p><div><button onClick={()=>onClip(c)}><ArrowRight size={14}/>Open on canvas</button>{c.result&&<button onClick={()=>{setChosen(ids=>ids.includes(c.id)?ids:[...ids,c.id]);setView('Compare');}}><Check size={14}/>Compare</button>}</div></article>)}
    </>}
    {view==='Compare'&&<>
      <h3>Against your current direction</h3><label>Target passage<select aria-label="Decision target" value={target} onChange={e=>setTarget(e.target.value)}>{data.turns.filter(t=>t.path==='main').map(t=><option key={t.id} value={t.id}>{t.text.slice(0,80)}</option>)}</select></label>
      <blockquote>{data.turns.find(t=>t.id===target)?.text}</blockquote>
      {!completed.length&&<p>No completed studies yet. Start a bounded run from a saved clip.</p>}
      <fieldset><legend>Findings to weigh together</legend>{completed.map(c=><label className="review-check" key={c.id}><input type="checkbox" checked={chosen.includes(c.id)} onChange={e=>setChosen(ids=>e.target.checked?[...ids,c.id]:ids.filter(id=>id!==c.id))}/>{c.result!.title}</label>)}</fieldset>
      <div className="evidence-columns">{compared.map(c=><article key={c.id}><h4>{c.title}</h4><small>OBSERVATION</small><p>{c.result!.observation}</p><small>LIMIT / DISAGREEMENT</small><p>{c.result!.caveat}</p><details><summary>Independent studies</summary>{c.result!.studies.map(s=><p key={s}>{s}</p>)}</details>{data.sources.filter(s=>s.id===c.result!.sourceId).map(s=><a key={s.id} href={safeUrl(s.url)||undefined} target="_blank" rel="noreferrer">{s.title}</a>)}</article>)}</div>
      <fieldset className="decision-options"><legend>Your decision</legend>{(['stay','borrow','redirect'] as const).map(v=><label key={v}><input type="radio" name="decision" checked={action===v} onChange={()=>setAction(v)}/>{v==='stay'?'Keep direction':v==='borrow'?'Borrow a finding':'Start a new direction'}</label>)}</fieldset>
      <label>What should change?<textarea aria-label="Decision rationale" rows={4} value={rationale} onChange={e=>setRationale(e.target.value)} placeholder="Your synthesis, including what remains uncertain."/></label>
      <p className="review-disclosure">Your written decision, not an agent recommendation. Redirect creates a separate path; it never overwrites the original.</p>
      <button disabled={!compared.length||!rationale.trim()} onClick={decide}><Check size={14}/>Record decision</button>
    </>}
    {view==='Sources'&&<>
      <h3>Evidence, with its origin intact.</h3>{data.sources.map(s=><details className="source-record" key={s.id}><summary>{s.title}</summary><small>{s.origin}</small><p>{s.excerpt}</p><a href={safeUrl(s.url)||undefined} target="_blank" rel="noreferrer"><Link size={12}/>Open original source</a></details>)}
      <form onSubmit={e=>{e.preventDefault();addSource();}}><h3>Add source material</h3><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} required/></label><label>Source URL<input type="url" value={url} onChange={e=>setUrl(e.target.value)} required/></label><label>Excerpt<textarea rows={4} value={excerpt} onChange={e=>setExcerpt(e.target.value)} required/></label><button><Bookmark size={14}/>Save source</button></form>
    </>}
    {view==='Decisions'&&<>
      <div className="review-toolbar"><h3>What you chose, and why</h3><button aria-label="Export investigation" title="Export investigation" onClick={download}><ArrowDownToLine size={16}/></button></div>
      {!(data.decisions||[]).length&&<div className="review-empty"><FileText/><p>No decisions recorded. Your conversation remains the source of truth.</p></div>}
      {(data.decisions||[]).slice().reverse().map(d=><article className="return-item" key={d.id}><small>{d.action.toUpperCase()} · {new Date(d.timestamp).toLocaleDateString()}</small><p>{d.rationale}</p><details><summary>Original target and investigations</summary><blockquote>{data.turns.find(t=>t.id===d.targetId)?.text}</blockquote>{data.clips.filter(c=>d.clipIds.includes(c.id)).map(c=><button key={c.id} onClick={()=>onClip(c)}>{c.title}<ArrowRight size={12}/></button>)}</details></article>)}
    </>}
    {view==='Run setup'&&<>
      <h3>Give curiosity a boundary.</h3><label>Saved passage<select aria-label="Run passage" value={clipId} onChange={e=>setClipId(e.target.value)}><option value="">Choose a clip</option>{data.clips.filter(c=>!c.result&&c.status==='saved').map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <fieldset><legend>Study lens</legend>{Object.entries(skills).map(([id,s])=><label className="skill-choice" key={id}><input type="radio" name="skill" checked={skill===id} onChange={()=>setSkill(id as Skill)}/><span>{s.name}<small>{s.question}</small></span></label>)}</fieldset>
      <label className="review-check"><input type="checkbox" checked={data.auto} onChange={e=>setData(d=>({...d,auto:e.target.checked}))}/>Allow automatic scouting</label>
      <label>Session run limit<select value={data.limit} onChange={e=>setData(d=>({...d,limit:Number(e.target.value)}))}>{[1,3,5,10].map(n=><option key={n}>{n}</option>)}</select></label>
      <p>{data.runs} of {data.limit} runs used. No paid calls.</p>
      <button disabled={!data.clips.some(c=>c.id===clipId&&c.status==='saved'&&!c.result)||data.runs>=data.limit} onClick={()=>{setData(d=>startRun(d,clipId,skill,Date.now()));setMessage('Bounded replay started.');setFilter('running');setView('Returns');}}><Play size={14}/>Start replay</button>
      <button onClick={()=>{setData(d=>({...d,auto:false,clips:d.clips.map(c=>c.status==='running'?{...c,status:'paused'}:c)}));setMessage('Running studies paused. Automatic scouting disabled.');}}><Pause size={14}/>Pause all studies</button>
      <p className="review-disclosure">Automatic triggers use direction words. Skill packs replay authored studies, not installed tools. Imported sources are not analyzed.</p>
    </>}
    </div><footer role="status">{message||'Local prototype · no live research · original paths preserved'}</footer>
  </section>;
}
