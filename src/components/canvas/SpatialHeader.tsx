'use client';

import { useEffect, useRef, useState } from 'react';
import { Aperture, Bookmark, Check, ChevronDown, Focus, GitBranch, Layers, LayoutGrid, ScanLine, Search, SlidersHorizontal, TextSelect, Workflow } from 'lucide-react';

const modes = [['macro','Overview',LayoutGrid],['context','Neighborhood',Focus],['micro','Passage',TextSelect]] as const;
type Depth = typeof modes[number][0];
type Props = {
  depth:Depth; branch:string; paths:string[]; clips:number; shelf:boolean; settings:boolean;
  navigate:(depth:Depth)=>void; selectPath:(path:string)=>void;
  showMemory:()=>void; search:()=>void; tidy:()=>void; configure:()=>void;
  review:()=>void;
};

export function SpatialHeader(p:Props){
  const [open,setOpen]=useState(false);
  const menu=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const dismiss=(e:PointerEvent)=>{if(!menu.current?.contains(e.target as Node))setOpen(false);};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);menu.current?.querySelector('button')?.focus();}};
    document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',escape);};
  },[open]);
  return <header className="field-header">
    <div className="field-brand"><Aperture size={20}/>Dreamcatcher</div>
    <div className="field-session" ref={menu}>
      <button title="Session paths" aria-expanded={open} onClick={()=>setOpen(!open)}><i/>San Francisco blues<ChevronDown size={13}/></button>
      {open&&<div className="field-paths"><small>SESSION PATHS</small>{p.paths.map((id,i)=><button key={id} onClick={()=>{p.selectPath(id);setOpen(false);}}><GitBranch size={14}/>{id==='main'?'Main path':'Continuation '+i}{id===p.branch&&<Check size={14}/>}</button>)}</div>}
    </div>
    <div className="field-tools"><button title="Review investigations" aria-label="Review investigations" onClick={p.review}><Workflow/></button><button title="Search" aria-label="Search" onClick={p.search}><Search/></button><button title="Memories" aria-label="Memories" aria-pressed={p.shelf} onClick={p.showMemory}><Bookmark/><span>{p.clips}</span></button><button title="Exploration settings" aria-label="Exploration settings" aria-pressed={p.settings} onClick={p.configure}><SlidersHorizontal/></button></div>
    <nav className="field-nav" aria-label="Depth of view"><span className="field-path-tag"><Layers size={14}/>{p.branch==='main'?'Main path':'Continuation'}</span>{modes.map(([key,label,Icon])=><button key={key} aria-pressed={p.depth===key} onClick={()=>p.navigate(key)}><Icon size={14}/>{label}</button>)}<button className="field-fit" title="Clean up and fit path" aria-label="Clean up and fit path" onClick={p.tidy}><ScanLine size={16}/></button></nav>
  </header>;
}
