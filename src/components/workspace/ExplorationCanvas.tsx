'use client';

import Link from 'next/link';
import Image from 'next/image';

import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, Bookmark, Check, ChevronLeft, Compass, ExternalLink, FileText, GitBranch, Maximize2, Minus, Pause, Play, Plus, Scissors, Settings2, Sparkles, X } from 'lucide-react';
import { automaticCandidate, clipRange, exportExploration, finishRuns, initialExploration, skills, startRun, type Clip, type Exploration, type Skill } from '@/lib/exploration';

const storageKey = 'dreamcatcher-canvas-lab-v1';
type Panel = 'thread' | 'clip' | 'settings' | 'source' | 'import' | 'synthesis';

export function ExplorationCanvas() {
  const [state, setState] = useState<Exploration>(initialExploration);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('Curated conversation · no live model calls');
  const [panel, setPanel] = useState<Panel | null>('thread');
  const [path, setPath] = useState('main');
  const [selected, setSelected] = useState('');
  const [sourceId, setSourceId] = useState('festival-1973');
  const [start, setStart] = useState('t3');
  const [end, setEnd] = useState('t4');
  const [title, setTitle] = useState('Who tells the local story?');
  const [clipping, setClipping] = useState(false);
  const [draft, setDraft] = useState('');
  const [zoom, setZoom] = useState(.8);
  const [importTitle, setImportTitle] = useState('');
  const [importUrl, setImportUrl] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const current = state.clips.find(c => c.id === selected);
  const turns = state.turns.filter(t => t.path === path);
  const source = state.sources.find(s => s.id === sourceId);
  const running = state.clips.filter(c => c.status === 'running').length;
  const unread = state.clips.filter(c => c.result?.disposition === 'unread').length;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed.turns) && Array.isArray(parsed.clips) && Array.isArray(parsed.sources)) setState(parsed); }
    } catch { setNotice('Saved exploration could not be read. The sample is open; export before closing.'); }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { setNotice('Device storage unavailable. Export to keep this work.'); } } }, [state, loaded]);
  useEffect(() => { const timer = setInterval(() => setState(s => finishRuns(s, Date.now())), 400); return () => clearInterval(timer); }, []);
  useEffect(() => { thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: 'smooth' }); }, [state.turns.length, path]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPanel(null); setClipping(false); } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, []);

  function openClip(c: Clip) { setSelected(c.id); setPanel('clip'); }
  function saveClip(explore: boolean) {
    try {
      const clip = clipRange(state.turns, start, end, title, crypto.randomUUID());
      setState(s => { const next = { ...s, clips: [...s.clips, clip] }; return explore ? startRun(next, clip.id, 'archive', Date.now()) : next; });
      setSelected(clip.id); setPanel('clip'); setClipping(false);
      setNotice(explore && state.runs < state.limit ? 'Replay started. Your main path stays open.' : 'Passage saved. No research started.');
    } catch (e) { setNotice((e as Error).message); }
  }
  function disposition(value: 'kept' | 'deferred' | 'dismissed') {
    if (!current?.result) return;
    const finding = current.result;
    setState(s => ({ ...s, clips: s.clips.map(c => c.id === current.id && c.result ? { ...c, result: { ...c.result, disposition: value } } : c), turns: value === 'kept' && finding.disposition !== 'kept' ? [...s.turns, { id: crypto.randomUUID(), path: 'main', role: 'note', text: `Borrowed from “${current.title}”: ${finding.inference}`, sourceId: finding.sourceId }] : s.turns }));
    setNotice(value === 'kept' ? 'Finding added to the main path with its source.' : `Finding ${value}. It remains attached to the clip.`);
  }
  function continueClip() {
    if (!current) return;
    const branch = `branch-${crypto.randomUUID()}`;
    setState(s => ({ ...s, turns: [...s.turns, ...current.turns.map(t => ({ ...t, id: crypto.randomUUID(), path: branch }))] }));
    setPath(branch); setPanel('thread'); setClipping(false); setNotice('Independent continuation. Your main path is unchanged.');
  }
  function send() {
    if (!draft.trim()) return;
    const text = draft.trim(); const id = crypto.randomUUID();
    setState(s => {
      let next: Exploration = { ...s, turns: [...s.turns, { id, path, role: 'you', text }] };
      if (s.auto && automaticCandidate(text) && s.runs < s.limit && !s.clips.some(c => c.status === 'running')) {
        const samePath = next.turns.filter(t => t.path === path);
        const clip = clipRange(next.turns, samePath[Math.max(0, samePath.length - 3)].id, id, 'A direction worth testing', crypto.randomUUID());
        clip.automatic = true;
        next = startRun({ ...next, clips: [...next.clips, clip] }, clip.id, 'challenge', Date.now());
      }
      return next;
    });
    setDraft(''); setNotice('Note added. Prototype mode does not generate a model reply.');
  }
  function download() {
    const url = URL.createObjectURL(new Blob([exportExploration(state)], { type: 'text/markdown' }));
    const a = document.createElement('a'); a.href = url; a.download = 'dreamcatcher-exploration.md'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function addSource() {
    try {
      const url = new URL(importUrl);
      if (!['https:', 'http:'].includes(url.protocol) || !importTitle.trim() || !excerpt.trim()) throw new Error('Add a title, a web URL, and an excerpt.');
      const id = crypto.randomUUID();
      setState(s => ({ ...s, sources: [...s.sources, { id, title: importTitle.trim(), url: url.href, excerpt: excerpt.trim(), origin: 'User-supplied excerpt · not independently verified' }] }));
      setSourceId(id); setPanel('source'); setImportTitle(''); setImportUrl(''); setExcerpt(''); setNotice('Source added locally. No webpage was fetched.');
    } catch { setNotice('Add a title, an http(s) URL, and an excerpt.'); }
  }

  return <div className="workspace dark exploration" data-ready={loaded}>
    <header className="ex-header"><Link className="ex-brand" href="/">dreamcatcher<span className="ex-beta">LAB</span></Link><span className="ex-project">San Francisco, beyond the headliners</span><div className="ex-header-actions"><span className="ex-replay">Curated replay</span>{unread > 0 && <button title="Review returned finding" aria-label="Review returned finding" onClick={() => { const c = state.clips.find(c => c.result?.disposition === 'unread'); if (c) openClip(c); }}><Sparkles size={16}/><span>{unread}</span></button>}<button title="Export exploration" aria-label="Export exploration" onClick={download}><ArrowDownToLine size={17}/></button><button title="Exploration settings" aria-label="Exploration settings" onClick={() => setPanel('settings')}><Settings2 size={17}/></button><Link title="Previous workspace" aria-label="Previous workspace" href="/?workspace=1"><ArrowUpRight size={17}/></Link></div></header>
    <div className="ex-body">
      <nav className="ex-rail" aria-label="Canvas tools"><button aria-label="Conversation" title="Conversation" aria-pressed={panel === 'thread'} onClick={() => { setPanel('thread'); setClipping(false); }}><FileText size={19}/></button><button aria-label="Clip a passage" title="Clip a passage" aria-pressed={clipping} onClick={() => { setPanel('thread'); setClipping(true); const p = turns; setStart(p[Math.max(0,p.length-4)].id); setEnd(p[Math.max(0,p.length-3)].id); }}><Scissors size={19}/></button><button aria-label="Add source" title="Add source" onClick={() => setPanel('import')}><Plus size={19}/></button><button aria-label="Accepted findings" title="Accepted findings" onClick={() => setPanel('synthesis')}><Sparkles size={19}/></button><span className="ex-rail-bottom"><Compass size={19}/></span></nav>
      <main className="ex-field">
        <div className="ex-field-head"><div><span className="ex-eyebrow">EXPLORATION 01</span><h1>Keep the thread.<br/><span>Follow the possibilities.</span></h1></div><button className="ex-auto" aria-pressed={state.auto} onClick={() => setPanel('settings')}><span className={state.auto ? 'ex-live-dot' : 'ex-idle-dot'}/>{state.auto ? 'Auto scouting on' : 'Auto scouting off'}</button></div>
        <div ref={board} className="ex-board" aria-label="Exploration canvas" onPointerDown={e => { if ((e.target as HTMLElement).closest('button,a,input,textarea')) return; drag.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (!drag.current) return; e.currentTarget.scrollLeft = drag.current.left - (e.clientX-drag.current.x); e.currentTarget.scrollTop = drag.current.top - (e.clientY-drag.current.y); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          <div style={{ width: 1450 * zoom, height: Math.max(950, turns.length * 175 + 100, state.clips.length * 360 + 120) * zoom }}><div className="ex-scene" style={{ transform: `scale(${zoom})` }}>
            <div className="ex-lane-label" style={{ left: 70 }}><span>01</span> {path === 'main' ? 'MAIN PATH' : 'CONTINUATION'}</div><div className="ex-lane-label" style={{ left: 535 }}><span>02</span> SAVED POSSIBILITIES</div><div className="ex-lane-label" style={{ left: 1000 }}><span>03</span> WHAT COMES BACK</div>
            <svg className="ex-connections" width="1450" height={Math.max(950, turns.length * 175 + 100, state.clips.length * 360 + 120)} aria-hidden="true"><path d={`M 215 80 V ${turns.length * 175}`}/>{state.clips.map((c,i) => <g key={c.id}><path d={`M 360 ${Math.max(0,turns.findIndex(t => t.id === c.turns[0].id))*175+140} C 455 ${i*360+140}, 430 ${i*360+140}, 535 ${i*360+140}`}/><path className={c.status === 'running' ? 'ex-moving' : ''} d={`M 855 ${i*360+140} H 1000`}/></g>)}</svg>
            {turns.map((t,i) => <button key={t.id} className="ex-node ex-turn" style={{ left: 70, top: i*175+70 }} onClick={() => { setPanel('thread'); setNotice(`Selected turn ${i+1}`); document.getElementById(`turn-${t.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}><span className="ex-node-meta"><span className="ex-node-dot"/>{t.role === 'you' ? 'YOU' : 'WORKING NOTE'}<span>{String(i+1).padStart(2,'0')}</span></span><p>{t.text}</p>{t.sourceId && <span className="ex-tag">Source attached</span>}</button>)}
            {!state.clips.length && <button className="ex-empty-clip" style={{ left: 535, top: 245 }} onClick={() => { setClipping(true); setPanel('thread'); }}><Scissors size={24}/><h2>A thought worth keeping</h2><p>B.B. King and the local story</p><span>Clip this passage <ArrowUpRight size={14}/></span></button>}
            {state.clips.map((c,i) => <div key={c.id}><button className="ex-node ex-clip" data-active={c.id === selected} style={{ left: 535, top: i*360+70 }} onClick={() => openClip(c)}><span className="ex-node-meta"><Scissors size={14}/>{c.automatic ? 'AUTO CLIP' : 'CLIP'}<span>{c.turns.length} turns</span></span><h2>{c.title}</h2><p>{c.turns[0].text}</p><footer><span>{c.status === 'running' && <span className="ex-live-dot"/>}{c.status === 'ready' ? 'Finding returned' : c.status}</span><ArrowUpRight size={15}/></footer></button>{c.result ? <button className="ex-node ex-finding" style={{ left: 1000, top: i*360+70 }} onClick={() => openClip(c)}><span className="ex-node-meta"><Sparkles size={14}/>FINDING<span>{c.result.disposition}</span></span><h2>{c.result.title}</h2><p>{c.result.observation}</p><footer><span>{c.result.sourceId ? '01 source · replay' : 'No supported evidence'}</span><ArrowUpRight size={15}/></footer></button> : <div className="ex-run-ghost" style={{ left: 1000, top: i*360+110 }}><GitBranch size={22}/><span>{c.status === 'running' ? 'Two studies. One review.' : c.status === 'paused' ? 'Investigation paused' : 'No investigation requested'}</span></div>}</div>)}
            {state.sources.map((s,i) => <button key={s.id} className="ex-node ex-source-node" style={{ left: 1000, top: state.clips.length*360+220+i*200 }} onClick={() => { setSourceId(s.id); setPanel('source'); }}><span className="ex-node-meta"><Bookmark size={14}/>SOURCE<span>{i+1}</span></span><h2>{s.title}</h2><p>{s.excerpt}</p><footer><span>Web excerpt</span><ExternalLink size={14}/></footer></button>)}
          </div></div>
        </div>
        <div className="ex-canvas-tools"><button title="Zoom out" aria-label="Zoom out" onClick={() => setZoom(z => Math.max(.4,z-.1))}><Minus size={16}/></button><output>{Math.round(zoom*100)}%</output><button title="Zoom in" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(1.3,z+.1))}><Plus size={16}/></button><button title="Fit exploration" aria-label="Fit exploration" onClick={() => { setZoom(Math.max(.4,Math.min(.85,(board.current?.clientWidth || 1000)/1450))); board.current?.scrollTo({left:0,top:0,behavior:'smooth'}); }}><Maximize2 size={16}/></button></div>
        {unread > 0 && <button className="ex-return" onClick={() => { const c = state.clips.find(c => c.result?.disposition === 'unread'); if (c) openClip(c); }}><Sparkles size={15}/>{unread} finding{unread === 1 ? '' : 's'} returned<ArrowUpRight size={15}/></button>}
      </main>
      {panel && <aside className="ex-inspector" aria-label="Exploration details"><header><span>{panel === 'thread' ? clipping ? 'CLIP A PASSAGE' : path === 'main' ? 'MAIN CONVERSATION' : 'CONTINUATION' : panel === 'clip' ? 'PASSAGE & FINDINGS' : panel === 'settings' ? 'EXPLORATION SETTINGS' : panel === 'import' ? 'ADD SOURCE' : panel === 'synthesis' ? 'ACCEPTED FINDINGS' : 'SOURCE MATERIAL'}</span><button title="Close details" aria-label="Close details" onClick={() => setPanel(null)}><X size={17}/></button></header>
        {panel === 'thread' && <><div className="ex-thread-actions">{path !== 'main' && <button onClick={() => { setPath('main'); setClipping(false); }}><ChevronLeft size={14}/>Main path</button>}<button onClick={() => setClipping(v => !v)}><Scissors size={14}/>{clipping ? 'Cancel selection' : 'Clip passage'}</button></div>{clipping && <div className="ex-range"><label>Beginning<select aria-label="Beginning" value={start} onChange={e => setStart(e.target.value)}>{turns.map((t,i) => <option key={t.id} value={t.id}>{i+1}. {t.text.slice(0,48)}</option>)}</select></label><label>End<select aria-label="End" value={end} onChange={e => setEnd(e.target.value)}>{turns.map((t,i) => <option key={t.id} value={t.id}>{i+1}. {t.text.slice(0,48)}</option>)}</select></label><label>Passage name<input value={title} onChange={e => setTitle(e.target.value)} maxLength={120}/></label><div className="ex-action-row"><button onClick={() => saveClip(false)}><Bookmark size={14}/>Save only</button><button className="ex-primary" onClick={() => saveClip(true)} disabled={state.runs >= state.limit}><Compass size={14}/>Clip & explore</button></div></div>}<div className="ex-thread" ref={thread}>{turns.map((t,i) => <article key={t.id} id={`turn-${t.id}`} data-selected={clipping && i >= turns.findIndex(t => t.id === start) && i <= turns.findIndex(t => t.id === end)}><span className="ex-eyebrow">{String(i+1).padStart(2,'0')} / {t.role === 'you' ? 'YOU' : 'WORKING NOTE'}</span><p>{t.text}</p>{t.sourceId && <button onClick={() => { setSourceId(t.sourceId!); setPanel('source'); }}><ExternalLink size={13}/>Source</button>}</article>)}</div><form className="ex-composer" onSubmit={e => { e.preventDefault(); send(); }}><textarea aria-label="Continue conversation" placeholder="Continue your main path..." value={draft} onChange={e => setDraft(e.target.value)} maxLength={5000}/><footer><span>Local notes · no model reply</span><button aria-label="Send note" disabled={!draft.trim()}><ArrowUpRight size={19}/></button></footer></form></>}
        {panel === 'clip' && current && <div className="ex-detail"><span className="ex-eyebrow">{current.automatic ? 'AUTOMATIC · DIRECTION CHANGE' : 'MANUALLY SELECTED'} / {current.turns.length} TURNS</span><h2>{current.title}</h2><details><summary>Original passage</summary>{current.turns.map(t => <p key={t.id}>{t.text}</p>)}</details><button onClick={continueClip}><GitBranch size={15}/>Continue from this clip</button><label>Skill pack<select value={current.skill} disabled={current.status === 'running' || !!current.result} onChange={e => setState(s => ({ ...s, clips: s.clips.map(c => c.id === selected ? { ...c, skill: e.target.value as Skill } : c) }))}>{Object.entries(skills).map(([id,s]) => <option key={id} value={id}>{s.name}</option>)}</select></label><p className="ex-muted">{skills[current.skill].question}</p><div className="ex-run-status"><span className="ex-eyebrow">{current.status} / CURATED REPLAY</span>{current.status === 'running' ? <button onClick={() => setState(s => ({ ...s, clips: s.clips.map(c => c.id === selected ? { ...c, status: 'paused', due: undefined } : c) }))}><Pause size={14}/>Pause</button> : !current.result && <button disabled={current.status !== 'paused' && state.runs >= state.limit} onClick={() => { if (current.status === 'paused') setState(s => ({ ...s, clips: s.clips.map(c => c.id === selected ? { ...c, status: 'running', due: Date.now()+6500 } : c) })); else setState(s => startRun(s, selected, current.skill, Date.now())); }}><Play size={14}/>{current.status === 'paused' ? 'Resume' : 'Explore'}</button>}</div>{current.result && <><h3>{current.result.title}</h3><span className="ex-eyebrow">OBSERVATION</span><p>{current.result.observation}</p><span className="ex-eyebrow">EDITOR&apos;S INFERENCE</span><p>{current.result.inference}</p><p className="ex-caveat">{current.result.caveat}</p>{current.result.sourceId && <button className="ex-source-link" onClick={() => { setSourceId(current.result!.sourceId!); setPanel('source'); }}><FileText size={17}/>1973 festival archive<ExternalLink size={14}/></button>}<details><summary>Two scout studies</summary>{current.result.studies.map(s => <p key={s}>{s}</p>)}</details><div className="ex-action-row"><button className="ex-primary" disabled={current.result.disposition === 'kept'} onClick={() => disposition('kept')}><Check size={14}/>{current.result.disposition === 'kept' ? 'Borrowed' : 'Borrow finding'}</button><button disabled={current.result.disposition === 'kept'} onClick={() => disposition('deferred')}>Later</button><button disabled={current.result.disposition === 'kept'} onClick={() => disposition('dismissed')}>Dismiss</button></div><p className="ex-muted">{current.result.disposition}</p><button onClick={() => { continueClip(); setDraft(current.result!.inference); }}><GitBranch size={14}/>Explore this direction</button></>}</div>}
        {panel === 'settings' && <div className="ex-detail"><h2>Curiosity, with boundaries.</h2><label className="ex-toggle"><input type="checkbox" checked={state.auto} onChange={e => setState(s => ({ ...s, auto: e.target.checked }))}/>Automatic scouting</label><p>Prototype trigger: a new note containing a choice such as “focus”, “instead”, or “for now” captures up to three turns. One automatic investigation at a time.</p><label>Session limit<select value={state.limit} onChange={e => setState(s => ({ ...s, limit: Number(e.target.value) }))}>{[1,3,5,10].map(n => <option key={n} value={n}>{n} investigations</option>)}</select></label><p>{state.runs} initiated · {running} running · no API spend</p><h3>Installed prototype skills</h3>{Object.entries(skills).map(([id,s]) => <section className="ex-skill" key={id}><h4>{s.name}</h4><p>{s.question}</p></section>)}<p className="ex-caveat">All three use authored replay results. No live browsing, external tools, medical advice, or publishing permissions. Imported sources are saved but not analyzed by these replays.</p><button onClick={() => { setState(s => ({ ...s, auto: false, clips: s.clips.map(c => c.status === 'running' ? { ...c, status: 'paused', due: undefined } : c) })); setNotice('Automatic scouting off. Running investigations paused.'); }}><Pause size={15}/>Pause all scouting</button></div>}
        {panel === 'source' && source && <div className="ex-detail"><span className="ex-eyebrow">WEB EXCERPT</span><h2>{source.title}</h2>{source.id === 'festival-1973' && <Image className="ex-poster" src="https://www.sfblues.com/archives/1973/poster.jpg" alt="Archival poster for the 1973 San Francisco Blues Festival" width={300} height={400} unoptimized/>}<div className="ex-document"><FileText size={26}/><span>{new URL(source.url).hostname}</span><p>{source.excerpt}</p></div><p className="ex-muted">{source.origin}</p><a className="ex-source-link" href={source.url} target="_blank" rel="noopener noreferrer">Open original source<ExternalLink size={15}/></a><h3>Connected findings</h3>{state.clips.filter(c => c.result?.sourceId === source.id).map(c => <button key={c.id} onClick={() => openClip(c)}><GitBranch size={15}/>{c.title}</button>)}<button onClick={() => { setPath('main'); setPanel('thread'); }}><ChevronLeft size={15}/>Back to main path</button></div>}
        {panel === 'import' && <form className="ex-detail" onSubmit={e => { e.preventDefault(); addSource(); }}><h2>Bring the evidence with you.</h2><label>Source title<input required value={importTitle} onChange={e => setImportTitle(e.target.value)} maxLength={180}/></label><label>Original URL<input type="url" required value={importUrl} onChange={e => setImportUrl(e.target.value)}/></label><label>Your excerpt<textarea required rows={8} value={excerpt} onChange={e => setExcerpt(e.target.value)} maxLength={8000}/></label><p className="ex-muted">Stored on this device. No page fetch or verification.</p><button className="ex-primary"><Plus size={15}/>Add to canvas</button></form>}
        {panel === 'synthesis' && <div className="ex-detail"><h2>What changed your thinking.</h2>{!state.clips.some(c => c.result?.disposition === 'kept') && <p>No findings accepted yet.</p>}{state.clips.filter(c => c.result?.disposition === 'kept').map(c => <section className="ex-skill" key={c.id}><h3>{c.result!.title}</h3><p>{c.result!.inference}</p><button onClick={() => openClip(c)}><GitBranch size={14}/>Trace to passage</button></section>)}<button onClick={download}><ArrowDownToLine size={15}/>Export with provenance</button><p className="ex-muted">Collected findings, not a new AI synthesis. Uncertainty stays attached.</p></div>}
      </aside>}
    </div>
    <footer className="ex-status"><span role="status">{notice}</span><span>{running ? `${running} exploring` : 'Local prototype'} · {state.clips.length} clips</span></footer>
  </div>;
}
