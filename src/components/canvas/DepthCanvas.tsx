'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ArrowLeft, ArrowRight, ArrowUp, Bookmark, Compass, FileText, GitBranch, ListTree, Pause, Play, Scissors, X } from 'lucide-react';
import { GraphCanvas } from './GraphCanvas';
import { SpatialHeader } from './SpatialHeader';
import { InvestigationReview } from './InvestigationReview';
import { ToastProvider } from '@/components/ui/Toast';
import { SearchBar } from '@/components/ui/SearchBar';
import { useGraphStore } from '@/stores/graph-store';
import { useUIStore } from '@/stores/ui-store';
import { useSessionStore } from '@/stores/session-store';
import { useMemoryStore } from '@/stores/memory-store';
import { initialExploration, clipRange, startRun, finishRuns, skills, automaticCandidate, exportExploration, type Clip, type Exploration, type Skill } from '@/lib/exploration';
import type { GraphNode, GraphEdge } from '@/types/graph';

const KEY = 'dreamcatcher-spatial-lab-v1';
const demoLabels: Record<string,string> = {t1:'1970s blues',t2:'Editorial angle',t3:'B.B. King',t4:'Period lineup',t5:'Club audiences',t6:'Working outline'};
type Depth = 'macro' | 'context' | 'micro';

export function DepthCanvas() {
  const [data, setData] = useState<Exploration>(initialExploration);
  const [ready, setReady] = useState(false);
  const [clipId, setClipId] = useState('');
  const [start, setStart] = useState('t3');
  const [end, setEnd] = useState('t4');
  const [name, setName] = useState('The local story');
  const [draft, setDraft] = useState('');
  const [branch, setBranch] = useState('main');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [review,setReview]=useState(false);
  const closeReview=useCallback(()=>setReview(false),[]);
  const [notice, setNotice] = useState('Local prototype · scouts replay curated studies');
  const [selecting, setSelecting] = useState(false);
  const returnView = useRef<{scale:number;panX:number;panY:number}|null>(null);
  const cameraMotion = useRef<gsap.core.Tween | null>(null);
  const depth = useUIStore(s => s.spatialDepth);
  const selected = useUIStore(s => s.selectedNodeId);
  const shelf = useMemoryStore(s => s.shelfOpen);
  const current = data.clips.find(c => c.id === clipId);
  const selectedTurn = data.turns.find(t => t.id === selected);
  const path = data.turns.filter(t => t.path === branch);
  const selectedClip = data.clips.find(c => c.id === selected || selected?.startsWith(`${c.id}-`));

  useEffect(()=>{
    const turns=data.turns.filter(t=>t.path===branch);
    const a=turns.findIndex(t=>t.id===start), b=turns.findIndex(t=>t.id===end);
    useUIStore.setState({spatialRange: selecting && a>=0 && b>=a ? turns.slice(a,b+1).map(t=>t.id):[]});
    return ()=>{useUIStore.setState({spatialRange:[]});};
  },[selecting,start,end,branch,data.turns]);

  useEffect(() => useUIStore.subscribe((next, previous) => {
    if (!next.selectedNodeId || next.selectedNodeId === previous.selectedNodeId) return;
    const node = useGraphStore.getState().nodes.find(n => n.id === next.selectedNodeId);
    setClipId(node?.metadata.investigation || '');
    setSourceOpen(node?.metadata.investigationRole === 'source');
  }), []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
    if (cancelled) return;
    try { const raw = localStorage.getItem(KEY); if (raw) { const saved = JSON.parse(raw); if (saved.turns?.length && Array.isArray(saved.clips) && Array.isArray(saved.sources)) setData(saved); } } catch { setNotice('Saved lab could not be loaded. Original sessions are untouched.'); }
    useSessionStore.setState({ loaded: true, activeSessionId: 'spatial-lab', sessions: [{id:'spatial-lab',name:'San Francisco blues / exploration',phase:'idle',createdAt:Date.now(),updatedAt:Date.now()}] });
    const narrow=window.innerWidth<=760;
    const fieldWidth=window.innerWidth;
    const scale=narrow ? Math.min(.75,(window.innerHeight*.46)/490) : Math.min(1,(fieldWidth-90)/920);
    useUIStore.setState({ spatialEnabled:true, spatialDepth:'macro', selectedNodeId:null, inspectorOpen:false, spatialFocus:[], scale, panX:fieldWidth*.5-(narrow?0:80*scale), panY:window.innerHeight*(narrow?.41:.49) });
    setReady(true);
    });
    return () => { cancelled = true; cameraMotion.current?.kill(); useUIStore.setState({spatialEnabled:false,spatialFocus:[]}); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    Promise.resolve().then(() => localStorage.setItem(KEY,JSON.stringify(data))).catch(() => setNotice('Storage unavailable. Export before leaving.'));
    const old = useGraphStore.getState();
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const positions: Record<string,{x:number;y:number}> = {};
    const link = (from:string,to:string,type:GraphEdge['type']='reply') => edges.push({id:`${from}:${to}`,from,to,type,weight:1});
    const paths = [...new Set(data.turns.map(t => t.path))];
    for (const [pi,p] of paths.entries()) {
      const turns = data.turns.filter(t => t.path === p);
      turns.forEach((t,i) => {
        nodes.push({id:t.id,type:'message',role:t.role === 'you' ? 'user' : 'ai',text:t.text,label:demoLabels[t.id]||t.text.slice(0,45),parentId:turns[i-1]?.id || null,timestamp:1790000000000+nodes.length*60000,metadata:{}});
        positions[t.id] = old.bodies[t.id] || (window.innerWidth<=760
          ? {x:Math.sin(i*1.35)*100+pi*180,y:(i-2.5)*88}
          : {x:i*160-320,y:Math.sin(i*.8)*90+pi*250});
        if (i) link(turns[i-1].id,t.id);
      });
    }
    data.clips.forEach((c,i) => {
      const anchor = c.turns[c.turns.length-1]?.id;
      const a = positions[anchor] || {x:0,y:0};
      const hub = old.bodies[c.id] || {x:a.x+70+i*170,y:a.y+300};
      nodes.push({id:c.id,type:'clip',role:'user',text:c.turns.map(t=>t.text).join('\n\n'),label:c.title,parentId:anchor,timestamp:1790001000000+i*1000,metadata:{investigation:c.id,investigationRole:'clip'}});
      positions[c.id]=hub;
      if (positions[anchor]) link(anchor,c.id,'clips_to');
      if(c.status !== 'saved') {
        const source = data.sources.find(s => s.id === c.result?.sourceId);
        const parts = [{id:'scout-a',label:'Archive scout',text:c.result?.studies[0] || 'Curated replay: inspecting the supplied archive.',kind:'scout' as const,x:-110,y:70},{id:'scout-b',label:'Counterpoint scout',text:c.result?.studies[1] || 'Curated replay: testing the limits of the evidence.',kind:'scout' as const,x:110,y:70},...(c.result ? [{id:'finding',label:c.result.title,text:c.result.observation+'\n\nInference: '+c.result.inference,kind:'finding' as const,x:0,y:170}] : []),...(source ? [{id:'source',label:source.title,text:source.excerpt,kind:'source' as const,x:170,y:170}] : [])];
        parts.forEach(p => { const id=`${c.id}-${p.id}`;nodes.push({id,type:'message',role:'ai',text:p.text,label:p.label,parentId:c.id,timestamp:1790002000000+i*1000,metadata:{investigation:c.id,investigationRole:p.kind}});positions[id]=old.bodies[id] || {x:hub.x+p.x,y:hub.y+p.y};link(c.id,id,p.kind==='source'?'references':'branch'); });
      }
    });
    const active = data.turns.filter(t=>t.path===branch).at(-1)?.id || null;
    useMemoryStore.setState({ memories: data.clips.map(c => ({
      id:c.id,name:c.title,content:c.turns.map(t=>t.text).join('\n\n'),context:'Spatial lab passage',tags:[],sourceNodeId:c.turns[0].id,sourcePathNodeIds:c.turns.map(t=>t.id),createdAt:1790000000000,type:'subgraph' as const,
    })) });
    old.loadGraph(nodes,edges,positions,active);
    // Stable topology during inspection; dragging still moves these same bodies.
    for(const b of Object.values(useGraphStore.getState().bodies)){b.fx=b.x;b.fy=b.y;}
  }, [data, ready, branch]);
  useEffect(() => {const t=setInterval(()=>setData(d=>finishRuns(d,Date.now())),400);return()=>clearInterval(t);},[]);

  const moveCamera = useCallback((target:{scale:number;panX:number;panY:number}) => {
    cameraMotion.current?.kill();
    const ui=useUIStore.getState();
    useUIStore.setState({animTarget:null});
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ui.setTransform(target.scale,target.panX,target.panY);return;}
    const view={scale:ui.scale,panX:ui.panX,panY:ui.panY};
    cameraMotion.current=gsap.to(view,{...target,duration:.36,ease:'power2.out',onUpdate:()=>useUIStore.getState().setTransform(view.scale,view.panX,view.panY)});
  },[]);

  const changeDepth = useCallback((next:Depth, target?:string) => {
    const ui=useUIStore.getState();
    if(next==='macro') { useUIStore.setState({spatialDepth:next,spatialFocus:[],selectedNodeId:null,inspectorOpen:false}); if(returnView.current) {moveCamera(returnView.current);returnView.current=null;} setSelecting(false);setSourceOpen(false);return; }
    if(!returnView.current) returnView.current={scale:ui.scale,panX:ui.panX,panY:ui.panY};
    const id=target || ui.selectedNodeId || useGraphStore.getState().activeNodeId;
    const node=useGraphStore.getState().nodes.find(n=>n.id===id);
    const focus=node?.metadata.investigation ? useGraphStore.getState().nodes.filter(n=>n.metadata.investigation===node.metadata.investigation).map(n=>n.id) : id ? useGraphStore.getState().getAncestralPath(id).slice(-4).map(n=>n.id) : [];
    useUIStore.setState({spatialDepth:next,spatialFocus:focus,selectedNodeId:id,inspectorOpen:false});
    const body=id ? useGraphStore.getState().bodies[id] : null;
    if(body){
      const desktop=window.innerWidth>760, scale=next==='micro'?1.45:1;
      const lens=next==='context'&&!node?.metadata.investigation;
      const x=window.innerWidth*(!desktop||lens ? .5 : next==='micro' ? .22 : .36);
      const y=desktop ? window.innerHeight*(lens ? .34 : .43) : Math.min(220,window.innerHeight*.25);
      moveCamera({scale,panX:x-body.x*scale,panY:y-body.y*scale});
    }
  },[moveCamera]);

  const passage = useCallback((nodeId:string, zone:'learn'|'remember') => {
    const node=data.turns.find(t=>t.id===nodeId);
    if(!node){setNotice('Select a conversation node to capture a passage.');return;}
    const ancestors=useGraphStore.getState().getAncestralPath(nodeId).filter(n=>data.turns.some(t=>t.id===n.id));
    const selectedIds=useUIStore.getState().selectedNodeIds;
    const chosen=ancestors.filter(n=>selectedIds.has(n.id));
    setStart(chosen[0]?.id || nodeId);setEnd(nodeId);setBranch(node.path);setName(node.text.slice(0,48));setClipId('');setSelecting(true);setSettings(false);setSourceOpen(false);changeDepth('micro',nodeId);
    setNotice(zone==='learn'?'Explore this passage after confirming its boundaries.':'Save this passage without starting research.');
  },[data.turns,changeDepth]);

  function save(explore:boolean){try{const c=clipRange(data.turns,start,end,name,crypto.randomUUID());setData(d=>{const n={...d,clips:[...d.clips,c]};return explore?startRun(n,c.id,'archive',Date.now()):n;});setClipId(c.id);setSelecting(false);setNotice(explore?'Curated investigation started. Main path stays intact.':'Saved to memory. No investigation started.');}catch(e){setNotice((e as Error).message);}}
  function open(c:Clip){setClipId(c.id);setSelecting(false);setSettings(false);useMemoryStore.getState().setShelfOpen(false);changeDepth('context',c.id);}
  function send(){if(!draft.trim())return;const text=draft.trim(),id=crypto.randomUUID();setData(d=>{let n={...d,turns:[...d.turns,{id,path:branch,role:'you' as const,text}]};if(d.auto&&automaticCandidate(text)&&d.runs<d.limit&&!d.clips.some(c=>c.status==='running')){const turns=n.turns.filter(t=>t.path===branch);const c=clipRange(n.turns,turns[Math.max(0,turns.length-3)].id,id,'A choice worth exploring',crypto.randomUUID());c.automatic=true;n=startRun({...n,clips:[...n.clips,c]},c.id,'challenge',Date.now());}return n;});setDraft('');setNotice('Local note added. No live model call.');}
  function exportData(){const url=URL.createObjectURL(new Blob([exportExploration(data)],{type:'text/markdown'}));const a=document.createElement('a');a.href=url;a.download='dreamcatcher-spatial.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const focusClip=current || selectedClip;
  const relevantPath=selectedTurn ? data.turns.filter(t=>t.path===selectedTurn.path) : path;
  const preview=selectedTurn || path.at(-1);
  const turnIndex=relevantPath.findIndex(t=>t.id===preview?.id);
  const neighborhood=depth==='context'&&!settings&&!shelf&&!focusClip&&!selecting&&preview;
  const surface=shelf?'memory':settings?'settings':selecting?'capture':focusClip&&depth!=='macro'?'investigation':depth;
  const kept=data.clips.filter(c=>c.result?.disposition==='kept').length;
  const incoming=data.clips.find(c=>c.result?.disposition==='unread' && (depth==='macro'||shelf||settings||focusClip?.id!==c.id));
  const reader=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(depth==='micro'&&!selecting&&!shelf&&!settings&&!focusClip) reader.current?.querySelector('[data-current=true]')?.scrollIntoView({block:'nearest'});
  },[depth,selected,selecting,shelf,settings,focusClip]);
  function navigate(d:Depth,id?:string){setSettings(false);setSelecting(false);useMemoryStore.getState().setShelfOpen(false);if(d==='macro')setClipId('');changeDepth(d,id);}
  function tidy(){
    navigate('macro');
    const bounds=useGraphStore.getState().cleanupLayout();if(!bounds)return;
    const w=window.innerWidth,h=window.innerHeight,fw=w;
    const scale=Math.min(1,(fw-64)/Math.max(1,bounds.width),(h*.5)/Math.max(1,bounds.height));
    moveCamera({scale,panX:fw/2-bounds.centerX*scale,panY:h*.44-bounds.centerY*scale});
  }

  return <div className="workspace dark spatial-lab" data-ready={ready} data-depth={depth} data-surface={surface} onWheelCapture={()=>cameraMotion.current?.kill()} onPointerDownCapture={()=>cameraMotion.current?.kill()}>
    <GraphCanvas onPassageDrop={passage} onNodeAction={(id,action)=>{
      if(action==='branch'){
        const ids=new Set(useGraphStore.getState().getAncestralPath(id).map(n=>n.id));
        const turns=data.turns.filter(t=>ids.has(t.id));
        if(!turns.length){setNotice('Continue from the saved passage in its investigation.');changeDepth('context',id);return;}
        const pathId=crypto.randomUUID();
        setData(d=>({...d,turns:[...d.turns,...turns.map(t=>({...t,id:crypto.randomUUID(),path:pathId}))]}));setBranch(pathId);changeDepth('macro');setNotice('Independent continuation. Main path preserved.');
      }else changeDepth(action==='inspect'?'micro':'context',id);
    }}/><SearchBar/><ToastProvider/>
    <SpatialHeader depth={depth} branch={branch} paths={[...new Set(data.turns.map(t=>t.path))]} clips={data.clips.length} shelf={shelf} settings={settings} navigate={navigate} selectPath={p=>{setBranch(p);navigate('macro');}} tidy={tidy} search={()=>useUIStore.getState().setSearchOpen(true)} showMemory={()=>{setSettings(false);useMemoryStore.getState().setShelfOpen(!shelf);}} configure={()=>{useMemoryStore.getState().setShelfOpen(false);setSettings(!settings);}} review={()=>{setSettings(false);useMemoryStore.getState().setShelfOpen(false);setReview(true);}}/>
    {review&&<InvestigationReview data={data} setData={setData} onClose={closeReview} onClip={c=>{setReview(false);open(c);}} onPath={p=>{setBranch(p);navigate('macro');}}/>}
    {surface==='macro'&&<div className="atlas-title"><small>{branch==='main'?'MAIN PATH':'CONTINUATION'} / {String(path.length).padStart(2,'0')} TURNS</small><h1>San Francisco blues</h1></div>}
    {!shelf&&!settings&&depth==='macro'&&preview&&<details className="atlas-index" aria-label="Conversation index">
      <summary><ListTree size={15}/>Path index</summary>
      <div className="field-index">
      <div className="field-index-body"><h2>{branch==='main'?'Main path':'Continuation'}</h2><ol>{path.map((t,i)=><li key={t.id}><button aria-current={t.id===preview.id?'step':undefined} onClick={()=>navigate('context',t.id)}><small>{String(i+1).padStart(2,'0')}</small><span>{demoLabels[t.id]||t.text}</span><i/></button></li>)}</ol></div>
      <button className="field-preview" onClick={()=>navigate('micro',preview.id)}><span>{selectedTurn?'SELECTED TURN':'LATEST TURN'}<FileText size={14}/></span><strong>{demoLabels[preview.id]||'Conversation note'}</strong><p>{preview.text}</p></button>
      </div></details>}
    {depth!=='macro' && <button className="sp-return" onClick={()=>{changeDepth('macro');setClipId('');}}><ArrowLeft size={14}/>Return to overview</button>}
    <footer className="field-footer"><span className="field-local"><i/>Local replay</span><span className="field-notice" role="status">{notice}</span><span>{data.clips.length} clips · {kept} findings kept</span></footer>
    {incoming && <button className="sp-arrival" onClick={()=>open(incoming)}><Compass size={14}/>Finding returned</button>}
    {!shelf && !settings && depth==='macro' && selected && <div className="sp-node-actions"><button onClick={()=>{if(selectedClip)open(selectedClip);else {setClipId('');changeDepth('context',selected);}}}><FileText size={14}/>Focus</button><button onClick={()=>passage(selected,'remember')}><Bookmark size={14}/>Remember</button><button onClick={()=>passage(selected,'learn')}><Compass size={14}/>Explore</button></div>}
    {neighborhood&&<section className="turn-lens" aria-label="Neighborhood turn">
      <header><span>{preview.role==='you'?'YOUR TURN':'WORKING NOTE'}</span><div><button title="Previous turn" aria-label="Previous turn" disabled={turnIndex<=0} onClick={()=>navigate('context',relevantPath[turnIndex-1].id)}><ArrowLeft size={15}/></button><b>{String(turnIndex+1).padStart(2,'0')} / {String(relevantPath.length).padStart(2,'0')}</b><button title="Next turn" aria-label="Next turn" disabled={turnIndex===relevantPath.length-1} onClick={()=>navigate('context',relevantPath[turnIndex+1].id)}><ArrowRight size={15}/></button></div></header>
      <h2>{demoLabels[preview.id]||'Conversation note'}</h2><p>{preview.text}</p>
      <footer><button onClick={()=>navigate('micro',preview.id)}><FileText size={14}/>Read passage</button><button onClick={()=>passage(preview.id,'remember')}><Scissors size={14}/>Clip turn</button></footer>
    </section>}
    {!neighborhood&&(shelf || settings || depth!=='macro') && <section key={surface} className="sp-focus-panel" aria-label="Focused passage">
      <header><span>{shelf?'MEMORY SHELF':settings?'SCOUT SETTINGS':selecting?'CAPTURE PASSAGE':focusClip?'INVESTIGATION':'CONVERSATION'}</span><button aria-label="Close focus" onClick={()=>{useMemoryStore.getState().setShelfOpen(false);setSettings(false);changeDepth('macro');}}><X size={16}/></button></header>
      <div className="sp-panel-body" ref={reader}>
      {focusClip&&!shelf&&!settings&&!selecting&&<ol className="field-progress" aria-label="Investigation progress">{['Saved','Explored','Returned','Kept'].map((label,i)=>{
        const stage=focusClip.result?.disposition==='kept'?3:focusClip.result?2:focusClip.status!=='saved'?1:0;
        return <li key={label} data-done={i<=stage} aria-current={i===stage?'step':undefined}>{label}</li>;
      })}</ol>}
      {shelf ? <><h2>Saved passages</h2>{!data.clips.length&&<p>No saved passages yet.</p>}{data.clips.map(c=><button className="sp-memory" key={c.id} onClick={()=>open(c)}><Bookmark size={16}/><span>{c.title}<small>{c.turns.length} turns · {c.status}</small></span></button>)}</> : settings ? <><h2>Scout settings</h2><label className="sp-check"><input type="checkbox" checked={data.auto} onChange={e=>setData(d=>({...d,auto:e.target.checked}))}/>Automatic scouting</label><p>Prototype trigger: direction words in a new note, such as “focus” or “instead”. Zoom never starts research.</p><label>Investigation limit<select value={data.limit} onChange={e=>setData(d=>({...d,limit:Number(e.target.value)}))}>{[1,3,5,10].map(n=><option key={n}>{n}</option>)}</select></label><p>{data.runs} runs initiated. Curated replay, no API spend.</p><button onClick={()=>setData(d=>({...d,auto:false,clips:d.clips.map(c=>c.status==='running'?{...c,status:'paused'}:c)}))}><Pause size={14}/>Pause all</button><button onClick={exportData}>Export provenance</button></> : selecting ? <><h2>Clip passage</h2><label>Beginning<select aria-label="Beginning" value={start} onChange={e=>setStart(e.target.value)}>{path.map((t,i)=><option key={t.id} value={t.id}>{i+1}. {t.text.slice(0,45)}</option>)}</select></label><label>End<select aria-label="End" value={end} onChange={e=>setEnd(e.target.value)}>{path.map((t,i)=><option key={t.id} value={t.id}>{i+1}. {t.text.slice(0,45)}</option>)}</select></label><label>Name<input value={name} onChange={e=>setName(e.target.value)}/></label><div className="sp-passage-preview">{path.slice(path.findIndex(t=>t.id===start),path.findIndex(t=>t.id===end)+1).map(t=><p key={t.id}>{t.text}</p>)}</div><div className="sp-actions"><button onClick={()=>save(false)}><Bookmark size={14}/>Save only</button><button disabled={data.runs>=data.limit} onClick={()=>save(true)}><Compass size={14}/>Save & explore</button></div></> : focusClip ? <><span className="sp-meta">{focusClip.turns.length} TURNS · {focusClip.status.toUpperCase()} · REPLAY</span><h2>{focusClip.title}</h2><details open={depth==='micro'}><summary>Original passage</summary>{focusClip.turns.map(t=><p key={t.id}>{t.text}</p>)}</details><label>Skill pack<select disabled={focusClip.status==='running'||!!focusClip.result} value={focusClip.skill} onChange={e=>setData(d=>({...d,clips:d.clips.map(c=>c.id===focusClip.id?{...c,skill:e.target.value as Skill}:c)}))}>{Object.entries(skills).map(([id,s])=><option value={id} key={id}>{s.name}</option>)}</select></label>{!focusClip.result&&<button disabled={focusClip.status==='saved'&&data.runs>=data.limit} onClick={()=>setData(d=>focusClip.status==='running'?{...d,clips:d.clips.map(c=>c.id===focusClip.id?{...c,status:'paused'}:c)}:focusClip.status==='paused'?{...d,clips:d.clips.map(c=>c.id===focusClip.id?{...c,status:'running',due:Date.now()+6500}:c)}:startRun(d,focusClip.id,focusClip.skill,Date.now()))}>{focusClip.status==='running'?<Pause size={14}/>:<Play size={14}/>} {focusClip.status==='running'?'Pause':focusClip.status==='paused'?'Resume':'Explore'}</button>}{focusClip.result&&<><h3>{focusClip.result.title}</h3><span className="sp-meta">OBSERVATION</span><p>{focusClip.result.observation}</p><span className="sp-meta">INFERENCE</span><p>{focusClip.result.inference}</p><small>{focusClip.result.caveat}</small><details><summary>Scout studies</summary>{focusClip.result.studies.map(s=><p key={s}>{s}</p>)}</details>{focusClip.result.sourceId&&<button onClick={()=>setSourceOpen(v=>!v)}><FileText size={14}/>Inspect source</button>}{sourceOpen&&<figure><Image src="https://www.sfblues.com/archives/1973/poster.jpg" width={398} height={557} alt="1973 San Francisco Blues Festival poster" unoptimized/><figcaption>Festival archive · curated source</figcaption><a href="https://www.sfblues.com/archives/1973/" target="_blank" rel="noreferrer">Open original archive</a></figure>}<div className="sp-actions">{(['kept','deferred','dismissed'] as const).map(v=><button key={v} disabled={focusClip.result!.disposition==='kept'} onClick={()=>{setData(d=>({...d,clips:d.clips.map(c=>c.id===focusClip.id?{...c,result:{...c.result!,disposition:v}}:c),turns:v==='kept'?[...d.turns,{id:crypto.randomUUID(),role:'note',path:'main',text:`From “${focusClip.title}”: ${focusClip.result!.inference}`,sourceId:focusClip.result!.sourceId}]:d.turns}));setNotice(v==='kept'?'Finding borrowed into the main path. Source retained.':`Finding ${v}.`);}}>{v==='kept'?'Borrow':v==='deferred'?'Later':'Dismiss'}</button>)}</div></>}<button onClick={()=>{const id=crypto.randomUUID();setData(d=>({...d,turns:[...d.turns,...focusClip.turns.map(t=>({...t,id:crypto.randomUUID(),path:id}))]}));setBranch(id);setClipId('');setNotice('Independent continuation. Main path preserved.');changeDepth('macro');}}><GitBranch size={14}/>Continue from clip</button></> : <><h2>{selectedTurn ? demoLabels[selectedTurn.id] || 'Selected passage' : 'Conversation'}</h2>{(depth==='micro'?relevantPath:relevantPath.slice(Math.max(0,relevantPath.findIndex(t=>t.id===selected)-1),Math.max(0,relevantPath.findIndex(t=>t.id===selected)-1)+3)).map(t=><article className="sp-turn" data-current={t.id===selected} key={t.id}><span className="sp-meta">{String(relevantPath.indexOf(t)+1).padStart(2,'0')} / {t.role==='you'?'YOU':'WORKING NOTE'}</span><p>{t.text}</p><div className="sp-actions"><button onClick={()=>{setStart(t.id);setEnd(t.id);setBranch(t.path);setSelecting(true);setClipId('');changeDepth('micro',t.id);}}><Scissors size={14}/>Start clip here</button></div></article>)}</>}
      </div>
    </section>}
    <form className="sp-composer" onSubmit={e=>{e.preventDefault();send();}}>{branch!=='main'&&<button type="button" onClick={()=>{setBranch('main');changeDepth('macro');}}>Main path</button>}<input aria-label="Continue main path" value={draft} onChange={e=>setDraft(e.target.value)} placeholder={branch==='main'?'Continue the conversation...':'Continue this passage...'} maxLength={5000}/><button disabled={!draft.trim()} aria-label="Add note"><ArrowUp size={18}/></button></form>
  </div>;
}
