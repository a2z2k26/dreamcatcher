'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUp, Bookmark, Check, ChevronRight, Columns2, FileCheck2, GitBranch, LayoutGrid, Menu, MessageSquare, Plus, Search, Sparkles, Square, X } from 'lucide-react';
import { Offshoots, type OffshootHandle } from './Offshoots';
import { Splice } from './Splice';
import { GitMerge } from 'lucide-react';
import { saveOffshoot } from '@/lib/offshoots';
import { compositionMarkdown, downloadMarkdown } from '@/lib/composition';
import type { SpliceDraft } from '@/lib/decisions';
import { SessionInit } from '@/components/SessionInit';
import { GraphCanvas } from '@/components/canvas/GraphCanvas';
import { useSessionStore } from '@/stores/session-store';
import { useGraphStore } from '@/stores/graph-store';
import { useUIStore } from '@/stores/ui-store';
import { useMemoryStore } from '@/stores/memory-store';
import { useDecisionStore } from '@/stores/decision-store';
import { buildMessages } from '@/lib/context-builder';
import { decisionMarkdown, emptyNotes, recordDecision, shortlist, type ExplorationNotes } from '@/lib/decisions';
import type { GraphNode } from '@/types/graph';
import type { Memory } from '@/types/memory';
import { MODELS } from '@/lib/models';

type View = 'conversation' | 'map' | 'compare' | 'offshoots' | 'splice' | 'brief' | 'decisions' | 'memories';
const views = [{ id: 'conversation', label: 'Explore', icon: MessageSquare }, { id: 'map', label: 'Map', icon: GitBranch }, { id: 'compare', label: 'Compare', icon: Columns2 }, { id: 'offshoots', label: 'Offshoots', icon: Sparkles }, { id: 'splice', label: 'Splice', icon: GitMerge }, { id: 'brief', label: 'Brief', icon: FileCheck2 }] as const;

export function Workspace({modelConfigured}: {modelConfigured:boolean}) {
  const sessions = useSessionStore(s => s.sessions);
  const sessionId = useSessionStore(s => s.activeSessionId);
  const loaded = useSessionStore(s => s.loaded);
  const nodes = useGraphStore(s => s.nodes);
  const activeId = useGraphStore(s => s.activeNodeId);
  const selectedId = useUIStore(s => s.selectedNodeId);
  const memories = useMemoryStore(s => s.memories);
  const records = useDecisionStore(s => s.records);
  const recordsReady = useDecisionStore(s => s.ready);
  const storageError = useDecisionStore(s => s.error);
  const [view, setView] = useState<View>('conversation');
  const [navOpen, setNavOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [connection, setConnection] = useState(modelConfigured ? 'GPT-4o · configured' : 'Demo chat · no API key');
  const [choice, setChoice] = useState('');
  const [rationale, setRationale] = useState('');
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const offshootHandle = useRef<OffshootHandle | null>(null);
  const session = sessions.find(s => s.id === sessionId);
  const notes = (sessionId && records[sessionId]) || emptyNotes();
  const chosenNode = nodes.find(n => n.id === selectedId);
  const active = nodes.find(n => n.id === activeId);
  const decisions = Object.entries(records).filter(([, n]) => n.decision);

  useEffect(() => {
    useDecisionStore.getState().hydrate();
    void useMemoryStore.getState().loadFromDB();
    return () => abort.current?.abort();
  }, []);
  useEffect(() => { if (busy) bottom.current?.scrollIntoView({ block: 'end' }); }, [nodes, busy]);
  useEffect(() => {
    if (!navOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const controls = navigation.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input');
    controls?.[0]?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
      if (e.key !== 'Tab' || !controls?.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('keydown', close); previous?.focus(); };
  }, [navOpen]);

  function update(patch: Partial<ExplorationNotes>) {
    if (!sessionId) return false;
    return useDecisionStore.getState().update(sessionId, { ...notes, ...patch });
  }
  function pin(node: GraphNode) {
    try { update({ candidates: shortlist(notes.candidates, node) }); }
    catch (e) { setError((e as Error).message); }
  }
  async function saveMaterial(node: GraphNode) {
    const graph = useGraphStore.getState();
    const path = graph.getAncestralPath(node.id);
    const ids = new Set(path.map(n => n.id));
    try {
      await useMemoryStore.getState().saveMemory({
        id: crypto.randomUUID(), name: node.text.split('\n')[0].slice(0, 80), content: node.text,
        context: notes.objective, tags: [], sourceNodeId: node.id, sourcePathNodeIds: [...ids],
        createdAt: Date.now(), type: 'subgraph',
        graphSnapshot: { nodes: path, edges: graph.edges.filter(e => ids.has(e.from) && ids.has(e.to)) },
      });
      setNotice('Material saved on this device');
    } catch { setError('Could not save material. Check browser storage and try again.'); }
  }
  async function exploreMaterial(memory: Memory) {
    if (busy || switching) return;
    setSwitching(true);
    try {
      await useSessionStore.getState().saveCurrentSession();
      const seed: GraphNode = { id: crypto.randomUUID(), type: 'message', role: 'user', text: memory.content, label: memory.name, parentId: null, timestamp: Date.now(), metadata: {} };
      useSessionStore.getState().spawnFromClip({ ...memory, graphSnapshot: memory.graphSnapshot || { nodes: [seed], edges: [] } });
      await useSessionStore.getState().saveCurrentSession();
      useUIStore.getState().setSelectedNode(null);
      setDraft(''); setChoice(''); setRationale(''); setView('conversation');
    } catch { setError('Could not open saved material.'); }
    finally { setSwitching(false); }
  }
  async function navigateSession(id: string) {
    if (busy || switching) return;
    setSwitching(true);
    try {
      await useSessionStore.getState().switchSession(id);
      useUIStore.getState().setSelectedNode(null);
      setView('conversation'); setNavOpen(false); setDraft(''); setChoice(''); setRationale(''); setError(null);
    } catch { setError('Could not open this exploration. Your current work is still here.'); }
    finally { setSwitching(false); }
  }
  async function create(sample: boolean | 'portrait' = false) {
    if (busy || switching || !loaded) return;
    setSwitching(true);
    try {
      await useSessionStore.getState().saveCurrentSession();
      const id = useSessionStore.getState().createSession(sample === 'portrait' ? 'Portrait of a night worker' : sample ? 'How should we launch the first version?' : 'Untitled exploration');
      useUIStore.getState().setSelectedNode(null);
      setView('conversation'); setNavOpen(false); setDraft(''); setChoice(''); setRationale('');
      if (sample === 'portrait') {
        const graph = useGraphStore.getState();
        const root = crypto.randomUUID(), lamp = crypto.randomUUID(), doorway = crypto.randomUUID();
        const studies = [
          [root, 'Portrait of a night worker', 'Make a portrait of a watch repairer at closing time. The tools should tell us who she is.'],
          [lamp, 'The bench lamp', 'The bench lamp\n\nOne warm lamp grazes the cheek and the knuckles. The rest of the room falls nearly black. Keep the light small enough that a single gear casts a shadow.'],
          [doorway, 'Across the threshold', 'Across the threshold\n\nFrame her from the unlit hall. The doorway occupies the left third; her hands sit inside a square of light. Leave the face partially outside the frame.'],
        ];
        studies.forEach(([nodeId,label,text],i) => {
          graph.addNode({ id: nodeId, label, text, role: i ? 'ai' : 'user', type: 'message', parentId: i ? root : null, timestamp: Date.now()+i, metadata: {model:'Sample content'} }, {x:i ? 280 : 0,y:i === 2 ? 160 : 0});
          if (i) graph.addEdge({id:crypto.randomUUID(),from:root,to:nodeId,type:i === 1 ? 'reply' : 'branch',weight:1});
        });
        graph.setActiveNode(lamp);
        useDecisionStore.getState().update(id, { ...emptyNotes(), objective:'Make a portrait in which the work identifies the sitter.', criteria:'Keep the hands legible. Avoid a posed studio portrait.' });
        saveOffshoot({ id:crypto.randomUUID(),sessionId:id,sourceId:root,sourceText:studies[0][2],createdAt:Date.now(),
          branches:studies.slice(1).map(([nodeId,name,text]) => ({id:nodeId,name,text:text.split('\n\n')[1],model:'Authored sample'})),
          synthesis:'Both studies put the hands ahead of the face. Try the doorway composition with the bench lamp as the only light. Keep one bright gear at the fingertips; if the tools disappear at thumbnail size, the portrait loses its subject.',reviewer:'Authored sample',scope:'Illustrative text study, not a model run.' });
        await useSessionStore.getState().saveCurrentSession();
        setView('offshoots');
      } else if (sample) {
        const root = crypto.randomUUID();
        const now = Date.now();
        const messages = [
          { id: root, role: 'user' as const, text: 'We have a small team, six weeks, and an untested product. Should we launch publicly, run a private beta, or partner with a few customers?' },
          { id: crypto.randomUUID(), role: 'ai' as const, text: 'Private beta with 12 invited users\n\nRecruit people already doing the task. Give them a complete but narrow workflow, then watch where they get stuck.\n\nUpside: fast feedback and a manageable support load.\nTrade-off: less reach and a risk of overfitting to friendly users.\nFirst step: recruit four people outside your existing network.' },
          { id: crypto.randomUUID(), role: 'ai' as const, text: 'Public launch with a single use case\n\nOpen access to one polished workflow and measure completion, not sign-ups.\n\nUpside: diverse feedback and an early distribution test.\nTrade-off: noisy feedback, unpredictable support, and a first impression you cannot repeat.\nFirst step: define an activation event and set a daily onboarding limit.' },
          { id: crypto.randomUUID(), role: 'ai' as const, text: 'Three design partners\n\nWork closely with three teams who share the problem. Agree on a concrete outcome before building around their needs.\n\nUpside: deep context and stronger evidence of willingness to pay.\nTrade-off: slower learning across the market and pressure for bespoke features.\nFirst step: write a shared success criterion and a six-week exit condition.' },
        ];
        const graph = useGraphStore.getState();
        messages.forEach((m, i) => {
          graph.addNode({ ...m, label: m.text.slice(0, 30), type: 'message', parentId: i ? root : null, timestamp: now + i, metadata: i ? { model: 'Sample content' } : {} }, { x: i ? 300 : 0, y: i ? (i - 2) * 170 : 0 });
          if (i) graph.addEdge({ id: crypto.randomUUID(), from: root, to: m.id, type: i === 1 ? 'reply' : 'branch', weight: 1 });
        });
        graph.setActiveNode(messages[1].id);
        saveOffshoot({
          id: crypto.randomUUID(), sessionId: id, sourceId: root, sourceText: messages[0].text, createdAt: now,
          branches: [
            { id: 'cohort', name: 'An unassisted cohort', text: 'Invite four strangers to complete the workflow without a call. Log the first step each abandons. This tests whether the product explains itself, not whether someone will buy it.', model: 'Authored sample' },
            { id: 'partner', name: 'A paid partner pilot', text: 'Offer one team a fixed six-week pilot. Ask for a named owner and a fee before promising custom work. This tests commitment, not whether onboarding works unaided.', model: 'Authored sample' },
          ],
          synthesis: 'The launch options answer different questions. An unassisted cohort can expose friction; a paid pilot can expose weak commitment. Neither substitutes for the other. Before widening the beta, ask one team to commit to a fixed pilot without custom features.',
          reviewer: 'Authored sample', scope: 'Illustrative launch studies; neither experiment has been run.',
        });
        setNotice('New synthesis ready');
        useDecisionStore.getState().update(id, { ...emptyNotes(), objective: 'Choose a launch approach that gives us useful evidence in six weeks.', criteria: 'Speed of learning\nSupport burden\nEvidence of willingness to pay', candidates: messages.slice(1).map(m => ({ id: m.id, text: m.text, model: 'Sample content' })) });
        await useSessionStore.getState().saveCurrentSession();
      }
    } catch { setError('Could not create an exploration. Check browser storage and try again.'); }
    finally { setSwitching(false); }
  }
  async function importSources(items: string[]) {
    if (!loaded || !recordsReady || !sessionId || switching || busy) return;
    const graph = useGraphStore.getState();
    const existing = graph.nodes.filter(n => n.text.trim()).length;
    if (items.length !== 2 - existing || items.some(s => !s.trim() || s.length > 12000)) return;
    setSwitching(true);
    try {
      const now = Date.now();
      items.forEach((text,i) => {
        const id = crypto.randomUUID();
        graph.addNode({ id,text,label:text.split('\n')[0].slice(0,60),type:'clip',role:'user',parentId:null,timestamp:now+i,metadata:{} }, { x:(existing+i)*260,y:0 });
        if (!existing && i === 0) graph.setActiveNode(id);
      });
      if (!existing && (session?.name === 'Untitled exploration' || session?.name === 'Untitled Session')) useSessionStore.getState().renameSession(sessionId,items[0].split('\n')[0].slice(0,64));
      if (useSessionStore.getState().getActivePhase() === 'empty') useSessionStore.getState().transitionPhase('idle');
      await useSessionStore.getState().saveCurrentSession();
      setNotice('Sources saved on this device');
    } catch { setError('Sources could not be saved. Keep this tab open and export the source brief.'); }
    finally { setSwitching(false); }
  }
  function branch(node: GraphNode) {
    useGraphStore.getState().setActiveNode(node.id); setView('conversation');
    offshootHandle.current?.follow(node);
    setNotice('Branch point selected'); requestAnimationFrame(() => input.current?.focus());
  }
  function continueFromStudy(sourceId: string, study: string) {
    const node = useGraphStore.getState().nodes.find(n => n.id === sourceId);
    if (!node) { setError('Source node is no longer available.'); return; }
    useGraphStore.getState().setActiveNode(sourceId);
    setDraft(`Explore this direction further: ${study.slice(0, 700)}`);
    setView('conversation');
    requestAnimationFrame(() => input.current?.focus());
  }
  async function captureResult(text:string, recipe:SpliceDraft) {
    const graph = useGraphStore.getState(), id = crypto.randomUUID();
    if (busy || switching || !sessionId || !recipe.ids.every(source => graph.nodes.some(n => n.id===source))) return;
    const [a,b] = recipe.ids, pos = graph.positions[a];
    graph.addNode({id,type:'clip',role:'user',parentId:a,label:recipe.form,text,timestamp:Date.now(),metadata:{composition:{format:recipe.form,sourceIds:recipe.ids,takes:recipe.takes,origin:'external'}}},{x:(pos?.x || 0)+250,y:(pos?.y || 0)+90});
    graph.addEdge({id:crypto.randomUUID(),from:a,to:id,type:'branch',weight:1});
    graph.addEdge({id:crypto.randomUUID(),from:b,to:id,type:'references',weight:1});
    graph.setActiveNode(id); setView('conversation');
    requestAnimationFrame(()=>document.getElementById('message-'+id)?.scrollIntoView({block:'center'}));
    try {await useSessionStore.getState().saveCurrentSession(); setNotice('Linked result saved on this device');}
    catch {setError('Local save failed. Export the result before closing this tab.');}
  }
  async function send(splice?: { prompt: string; recipe: SpliceDraft }) {
    const text = (splice?.prompt ?? draft).trim();
    if (!text || busy || switching || !sessionId) return;
    setBusy(true); setError(null); if (!splice) setDraft('');
    const controller = new AbortController(); abort.current = controller;
    const graph = useGraphStore.getState();
    const userId = crypto.randomUUID(), aiId = crypto.randomUUID();
    const parent = splice?.recipe.ids[0] ?? graph.activeNodeId;
    const now = Date.now();
    const pos = parent ? graph.positions[parent] : { x: 0, y: 0 };
    graph.addNode({ id: userId, role: 'user', type: 'message', text, label: text.slice(0, 30), parentId: parent, timestamp: now, metadata: {} }, { x: (pos?.x || 0) + 190, y: pos?.y || 0 });
    if (parent) graph.addEdge({ id: crypto.randomUUID(), from: parent, to: userId, type: graph.getChildCount(parent) ? 'branch' : 'reply', weight: 1 });
    if (splice) graph.addEdge({ id: crypto.randomUUID(), from: splice.recipe.ids[1], to: userId, type: 'references', weight: 1, label: 'Splice source B' });
    graph.addNode({ id: aiId, role: 'ai', type: 'message', text: '', label: '...', parentId: userId, timestamp: now + 1, metadata: { model: 'openai/gpt-4o' } }, { x: (pos?.x || 0) + 380, y: pos?.y || 0 });
    graph.addEdge({ id: crypto.randomUUID(), from: userId, to: aiId, type: 'reply', weight: 1 });
    graph.setActiveNode(aiId);
    if (session?.name === 'Untitled exploration' || session?.name === 'Untitled Session') useSessionStore.getState().renameSession(sessionId, text.slice(0, 64));
    let output = '';
    const timeout = setTimeout(() => controller.abort(), 120_000);
    try {
      const context = buildMessages(graph.getAncestralPath(userId));
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal, body: JSON.stringify({ ...context, system: `${context.system}\nFollow the user's intent: make the requested artifact for creative tasks, explore alternatives for open questions, and discuss trade-offs for decisions. Distinguish assumptions from evidence.\nObjective: ${notes.objective}\nCriteria: ${notes.criteria}`, model: 'openai/gpt-4o' }) });
      if (!response.ok || !response.body) throw new Error(response.status === 429 ? 'Request limit reached. Wait a moment and try again.' : 'Model request failed. Check your OpenRouter configuration and retry.');
      const mock = response.headers.get('x-dreamcatcher-mode') === 'mock';
      setConnection(mock ? 'Mock response · no API key' : 'GPT-4o · connected');
      if (mock) graph.updateNodeMetadata(aiId, { model: 'Mock response' });
      const reader = response.body.getReader(), decoder = new TextDecoder();
      while (true) { const { done, value } = await reader.read(); if (done) break; output += decoder.decode(value, { stream: true }); graph.updateNodeText(aiId, output); }
      if (!output.trim()) throw new Error('The model returned no text. Try again.');
      if (splice) graph.updateNodeMetadata(aiId,{composition:{format:splice.recipe.form,sourceIds:splice.recipe.ids,takes:splice.recipe.takes,origin:mock ? 'mock' : 'model'}});
    } catch (e) {
      const message = controller.signal.aborted ? 'Response stopped.' : (e as Error).message;
      graph.updateNodeText(aiId, output ? `${output}\n\n[${message}]` : `[${message}]`); setError(message);
    } finally {
      clearTimeout(timeout); abort.current = null; setBusy(false);
      try { await useSessionStore.getState().saveCurrentSession(); } catch { setError('Conversation could not be saved. Keep this tab open.'); }
    }
  }
  function fitMap() {
    const bounds = useGraphStore.getState().cleanupLayout();
    if (!bounds || !map.current) return;
    const { width, height } = map.current.getBoundingClientRect();
    const scale = Math.min(1, (width - 100) / Math.max(1, bounds.width), (height - 120) / Math.max(1, bounds.height));
    useUIStore.setState({ scale, panX: width / 2 - bounds.centerX * scale, panY: height / 2 - bounds.centerY * scale });
  }
  function exportDecision() {
    if (!notes.decision) return;
    const url = URL.createObjectURL(new Blob([decisionMarkdown(notes.decision)], { type: 'text/markdown' }));
    const a = document.createElement('a'); a.href = url; a.download = 'dreamcatcher-decision.md'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="workspace dark">
    <SessionInit />
    {navOpen && <button className="ws-scrim" aria-label="Close navigation" onClick={() => setNavOpen(false)} />}
    <aside ref={navigation} className="ws-sidebar" data-open={navOpen} aria-label="Workspace navigation">
      <div className="ws-brand"><span className="ws-brand-mark"><GitBranch size={18} /></span><span>Dreamcatcher</span><button className="ws-icon ws-mobile" title="Close navigation" onClick={() => setNavOpen(false)}><X /></button></div>
      <button className="ws-new" onClick={() => void create()} disabled={busy || !loaded}><Plus size={16} /> New exploration</button>
      <label className="ws-search"><Search size={14} /><input aria-label="Find explorations" placeholder="Find an exploration" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <nav className="ws-navigation">
        <button data-active={view === 'decisions'} onClick={() => { setView('decisions'); setNavOpen(false); }}><FileCheck2 size={16} /> Decisions <span>{decisions.length}</span></button>
        <button data-active={view === 'memories'} onClick={() => { setView('memories'); setNavOpen(false); }}><Bookmark size={16} /> Saved material <span>{memories.length}</span></button>
      </nav>
      <div className="ws-section-label">Explorations <span>{sessions.length}</span></div>
      <nav className="ws-session-list" aria-label="Explorations">{sessions.filter(s => s.name.toLowerCase().includes(query.toLowerCase())).map(s => <button key={s.id} aria-current={s.id === sessionId ? 'page' : undefined} disabled={busy} onClick={() => void navigateSession(s.id)}><MessageSquare size={14} /><span>{s.name}</span>{records[s.id]?.decision && <Check size={13} />}</button>)}{query && !sessions.some(s => s.name.toLowerCase().includes(query.toLowerCase())) && <p className="ws-muted">No matching explorations.</p>}</nav>
      <div className="ws-sidebar-foot"><span className="ws-local-dot" /> Local workspace<span className="ws-mono">01</span></div>
    </aside>
    <main className="ws-main" inert={navOpen || switching} aria-busy={switching}>
      <header className="ws-header"><button className="ws-icon ws-mobile" title="Open navigation" onClick={() => setNavOpen(true)}><Menu /></button><span className="ws-muted">Workspace</span><ChevronRight size={12} /><span className="ws-header-title">{view === 'decisions' ? 'Decisions' : view === 'memories' ? 'Saved material' : session?.name || 'Loading exploration'}</span><span className="ws-local-label">On this device</span></header>
      {view !== 'decisions' && view !== 'memories' && <>
        <div className="ws-title-row"><div><input className="ws-title" aria-label="Exploration title" value={session?.name || ''} disabled={!loaded || busy} onChange={e => { if (sessionId) useSessionStore.getState().renameSession(sessionId, e.target.value); }} /><div className="ws-subtitle">{notes.decision ? 'Decision recorded' : 'Open exploration'}<span />{nodes.length} messages{nodes.some(n => n.metadata.model === 'Sample content') && <em>Sample exploration</em>}</div></div><button className="ws-button" onClick={() => setView('compare')} disabled={!notes.candidates.length}><Columns2 size={14} /> Compare <span className="ws-count">{notes.candidates.length}</span></button></div>
        <nav className="ws-tabs" aria-label="Exploration views">{views.map(v => <button key={v.id} aria-current={view === v.id ? 'page' : undefined} onClick={() => { setView(v.id); if (v.id === 'map') setTimeout(fitMap, 80); }}><v.icon size={14} />{v.label}{v.id === 'compare' && <span>{notes.candidates.length}</span>}</button>)}<span className="ws-tab-meta">{busy ? 'Generating response' : notes.decision ? 'Resolved' : 'In progress'}</span></nav>
      </>}
      {(error || storageError) && <div role="alert" className="ws-error">{error || storageError}<button className="ws-icon" title="Dismiss error" onClick={() => setError(null)}><X size={14} /></button></div>}
      <div className="ws-body" data-view={view}>
        <section className="ws-working" aria-label="Exploration content">
          {view === 'conversation' && <>
            <div className="ws-thread">
              {!nodes.length && <div className="ws-empty"><span className="ws-empty-symbol"><GitBranch size={28} /></span><h1>What are you working through?</h1><button className="ws-primary" disabled={!loaded || !recordsReady} onClick={() => setView('splice')}><GitMerge size={16}/> Combine my sources</button><button className="ws-sample-studio" disabled={busy || !loaded || !recordsReady} onClick={() => void create('portrait')}><GitMerge size={20}/><span><small>CREATIVE STUDY · 02 SOURCES</small>Portrait of a night worker</span><ChevronRight size={16}/></button><button className="ws-button" disabled={busy || !loaded || !recordsReady} onClick={() => void create(true)}>Try a sample exploration <ChevronRight size={14} /></button></div>}
              {nodes.map((n, i) => <article className="ws-message" id={'message-'+n.id} tabIndex={-1} key={n.id} data-role={n.role} data-current={activeId === n.id}>
                <div className="ws-message-head"><span className="ws-avatar">{n.role === 'user' ? 'Y' : 'D'}</span><strong>{n.role === 'user' ? 'You' : 'Dreamcatcher'}</strong><span className="ws-mono">{n.metadata.model === 'Sample content' ? 'Sample' : n.role === 'ai' ? MODELS.find(m => m.id === n.metadata.model)?.name || n.metadata.model || 'AI' : ''}</span><time>{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
                {n.metadata.composition && <div className="ws-artifact"><header><GitMerge size={16}/><strong>{n.metadata.composition.format}</strong><small>{n.metadata.composition.origin === 'external' ? 'Pasted result' : n.metadata.composition.origin === 'mock' ? 'Mock result' : 'Model result'}</small></header><div>{n.metadata.composition.sourceIds.map((id,j) => <a key={id} href={'#message-'+id}>Source {j ? 'B' : 'A'}: {nodes.find(s=>s.id===id)?.label || 'Unavailable'}</a>)}<button className="ws-button" onClick={() => downloadMarkdown('dreamcatcher-result.md',compositionMarkdown(n,nodes))}><ArrowDownToLine size={13}/> Export result</button></div></div>}
                <div className="ws-message-text">{n.text || <span className="ws-thinking">Thinking<span>...</span></span>}</div>
                <div className="ws-message-actions"><span className="ws-message-index">{String(i + 1).padStart(2, '0')}</span><button disabled={busy || !n.text} onClick={() => branch(n)}><GitBranch size={13} /> Branch here</button>{n.role === 'ai' && <button disabled={busy || !n.text || !recordsReady} aria-pressed={notes.candidates.some(c => c.id === n.id)} onClick={() => pin(n)}>{notes.candidates.some(c => c.id === n.id) ? <Check size={13} /> : <Plus size={13} />}{notes.candidates.some(c => c.id === n.id) ? 'Shortlisted' : 'Shortlist'}</button>}<button title="Save material" disabled={busy || !n.text || memories.some(m => m.sourceNodeId === n.id)} onClick={() => void saveMaterial(n)}><Bookmark size={13} />{memories.some(m => m.sourceNodeId === n.id) ? 'Saved' : 'Save'}</button></div>
              </article>)}<div ref={bottom} />
            </div>
            <form className="ws-composer" onSubmit={e => { e.preventDefault(); void send(); }}>
              {active && <div className="ws-branch-context"><GitBranch size={12} /><span>From: {active.text.slice(0, 65)}</span></div>}
              <textarea ref={input} aria-label="Message" placeholder={nodes.length ? 'Explore another angle...' : 'Ask a question or describe a decision...'} value={draft} onChange={e => setDraft(e.target.value)} disabled={!loaded || busy} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
              <div className="ws-composer-foot"><span className="ws-mono">{connection}</span>{busy ? <button type="button" className="ws-send" title="Stop response" onClick={() => abort.current?.abort()}><Square size={14} /></button> : <button className="ws-send" title="Send message" disabled={!draft.trim() || !loaded}><ArrowUp size={18} /></button>}</div>
            </form>
          </>}
          {view === 'map' && <div className="ws-map" ref={map}><GraphCanvas embedded /><div className="ws-map-tools"><button className="ws-button" disabled={!nodes.length} onClick={fitMap}><LayoutGrid size={14} /> Arrange</button><a className="ws-button" href="/canvas">Full canvas <ChevronRight size={14} /></a></div>{chosenNode && <div className="ws-map-selection"><button className="ws-icon ws-selection-close" title="Close selection" onClick={() => useUIStore.getState().setSelectedNode(null)}><X size={14} /></button><p>{chosenNode.text}</p><button className="ws-button" disabled={busy} onClick={() => branch(chosenNode)}><GitBranch size={14} /> Continue here</button>{chosenNode.role === 'ai' && <button className="ws-button" disabled={busy || !chosenNode.text || !recordsReady} aria-pressed={notes.candidates.some(c => c.id === chosenNode.id)} onClick={() => pin(chosenNode)}><Plus size={14} />{notes.candidates.some(c => c.id === chosenNode.id) ? 'Shortlisted' : 'Shortlist'}</button>}</div>}</div>}
          <div className="ws-splice-wrap" hidden={view !== 'splice'}><Splice key={sessionId + ':' + (nodes.length > 1)} nodes={nodes} busy={busy || switching || !recordsReady} draft={notes.splice} onDraft={splice => update({splice})} onImport={items => void importSources(items)} modelConfigured={modelConfigured} onResult={(text,recipe) => void captureResult(text,recipe)} onDevelop={(prompt,recipe) => { setView('conversation'); void send({prompt,recipe}); }}/></div>
          <div hidden={view !== 'offshoots'} className="ws-offshoot-wrap"><Offshoots key={sessionId} onReady={() => setNotice('New synthesis ready')} attachedId={notes.finding?.runId} onAttach={run => update({ finding: {runId:run.id,sourceId:run.sourceId,source:run.sourceText,reviewer:run.reviewer,text:run.synthesis,studies:run.branches} })} sessionId={sessionId} nodes={nodes} activeId={activeId} objective={notes.objective} criteria={notes.criteria} onContinue={continueFromStudy} handle={offshootHandle} /></div>
          {view === 'compare' && <div className="ws-comparison"><div className="ws-view-heading"><h2>Which direction holds up?</h2><span>{notes.candidates.length} / 4 alternatives</span></div>{!notes.candidates.length ? <div className="ws-empty"><Columns2 size={28} /><h2>No alternatives shortlisted</h2><button className="ws-button" onClick={() => setView('conversation')}>Back to exploration</button></div> : <>
            <div className="ws-candidates">{notes.candidates.map((c, i) => <article key={c.id} className="ws-candidate" data-chosen={choice === c.id}><header><span className="ws-mono">Alternative {String(i + 1).padStart(2, '0')}</span><button className="ws-icon" title="Remove alternative" onClick={() => { update({ candidates: notes.candidates.filter(n => n.id !== c.id) }); if (choice === c.id) setChoice(''); }}><X size={14} /></button></header><p>{c.text}</p><button className="ws-button" aria-pressed={choice === c.id} onClick={() => setChoice(c.id)}>{choice === c.id ? <Check size={14} /> : <Plus size={14} />}{choice === c.id ? 'Chosen direction' : 'Choose this direction'}</button></article>)}</div>
            <form className="ws-decision-form" onSubmit={e => { e.preventDefault(); try { const d = recordDecision(session?.name || 'Decision', notes, choice, rationale); if (update({ decision: d })) { setNotice('Decision recorded on this device'); setView('decisions'); } } catch (e) { setError((e as Error).message); } }}>{notes.finding && <aside className="ws-attachment"><span className="ws-mono">ATTACHED FINDING · {notes.finding.reviewer}</span><p>{notes.finding.text}</p><button type="button" className="ws-button" onClick={() => update({finding:undefined})}>Detach finding</button></aside>}<label htmlFor="rationale">Why this direction?</label><textarea id="rationale" placeholder="Trade-offs, evidence, and what would change your mind..." value={rationale} onChange={e => setRationale(e.target.value)} /><button className="ws-primary" disabled={!choice || !rationale.trim() || !recordsReady}><FileCheck2 size={15} />{notes.decision ? 'Update decision' : 'Record decision'}</button></form>
          </>}</div>}
          {view === 'decisions' && <div className="ws-library"><div className="ws-view-heading"><h1>Decisions</h1><span>{decisions.length} recorded</span></div>{!decisions.length && <div className="ws-empty"><FileCheck2 size={28} /><h2>No decisions recorded yet</h2><button className="ws-button" onClick={() => setView('compare')}>Review alternatives</button></div>}{decisions.map(([id, record]) => { const d = record.decision!; return <article className="ws-decision" key={id}><header><span className="ws-decision-status"><Check size={13} /> Recorded</span><time>{new Date(d.createdAt).toLocaleDateString()}</time></header><h2>{d.title}</h2><h3>Chosen direction</h3><p>{d.choice.text}</p><h3>Reasoning</h3><p>{d.rationale}</p>{d.finding && <><h3>Supporting synthesis · {d.finding.reviewer}</h3><p>{d.finding.text}</p></>}<details><summary>{d.alternatives.length} alternatives considered</summary>{d.alternatives.map(c => <p key={c.id}>{c.text}</p>)}</details><footer><button className="ws-button" disabled={busy} onClick={() => void navigateSession(id)}>Open exploration <ChevronRight size={14} /></button><button className="ws-button" onClick={() => { const url = URL.createObjectURL(new Blob([decisionMarkdown(d)], { type: 'text/markdown' })); const a = document.createElement('a'); a.href = url; a.download = 'dreamcatcher-decision.md'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }}><ArrowDownToLine size={14} /> Export</button></footer></article>; })}</div>}
          {view === 'memories' && <div className="ws-library"><div className="ws-view-heading"><h1>Saved material</h1><span>{memories.length} items</span></div>{!memories.length && <div className="ws-empty"><Bookmark size={28} /><h2>No saved material yet</h2><button className="ws-button" onClick={() => setView('conversation')}>Back to exploration</button></div>}{memories.map(m => <article className="ws-decision" key={m.id}><h2>{m.name}</h2><p>{m.content}</p><button className="ws-button" disabled={busy} onClick={() => void exploreMaterial(m)}>Explore from this <GitBranch size={14} /></button></article>)}</div>}
        </section>
        {!['decisions','memories'].includes(view) && <aside className="ws-brief"><div className="ws-brief-head"><FileCheck2 size={16} /><h2>Exploration brief</h2></div><label htmlFor="objective">The question</label><textarea id="objective" placeholder="What needs to be decided?" value={notes.objective} disabled={!recordsReady} onChange={e => update({ objective: e.target.value })} /><label htmlFor="criteria">What matters</label><textarea id="criteria" placeholder="Constraints and success criteria" value={notes.criteria} disabled={!recordsReady} onChange={e => update({ criteria: e.target.value })} /><div className="ws-brief-section"><h3>Shortlist <span>{notes.candidates.length}</span></h3>{notes.candidates.length ? notes.candidates.map((c,i) => <button className="ws-shortlist-row" key={c.id} onClick={() => setView('compare')}><span className="ws-mono">{String(i+1).padStart(2,'0')}</span><span>{c.text.split('\n')[0]}</span><ChevronRight size={12} /></button>) : <p className="ws-muted">No alternatives yet</p>}</div><div className="ws-brief-section"><h3>Outcome</h3>{notes.decision ? <><p>{notes.decision.rationale}</p><button className="ws-button" onClick={exportDecision}><ArrowDownToLine size={14} /> Export decision</button></> : <p className="ws-muted">Not decided</p>}</div><div className="ws-brief-bottom"><span className="ws-local-dot" />{storageError ? 'Storage needs attention' : 'Brief saved on this device'}</div></aside>}
      </div>
      <footer className="ws-status"><span role="status">{notice === 'New synthesis ready' ? <button className="ws-review-link" onClick={() => setView('offshoots')}>New synthesis ready <ChevronRight size={12}/></button> : notice || (busy ? 'Generating response...' : 'Ready')}</span><span>{nodes.length} messages <span className="ws-status-sep">/</span> {notes.candidates.length} shortlisted</span></footer>
    </main>
  </div>;
}
