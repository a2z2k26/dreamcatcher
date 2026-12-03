'use client';

import { useState } from 'react';
import { ArrowUpRight, Download, GitMerge } from 'lucide-react';
import type { GraphNode } from '@/types/graph';
import type { SpliceDraft } from '@/lib/decisions';
import { downloadMarkdown } from '@/lib/composition';

export function Splice({ nodes, busy, draft, onDraft, onImport, onDevelop, modelConfigured, onResult }: {
  modelConfigured:boolean; onResult:(text:string, recipe:SpliceDraft)=>void;
  nodes: readonly GraphNode[]; busy: boolean;
  draft?: SpliceDraft; onDraft: (draft: SpliceDraft) => void;
  onImport: (sources: string[]) => void;
  onDevelop: (prompt: string, recipe:SpliceDraft) => void;
}) {
  const sources = nodes.filter(n => n.text.trim());
  const preferred = sources.filter(n => n.role === 'ai');
  const [pasted, setPasted] = useState(['','']);
  const [result,setResult] = useState('');
  const first = preferred[0]?.id || sources[0]?.id || '';
  const fallback: SpliceDraft = { ids:[first,preferred[1]?.id || sources.find(n => n.id !== first)?.id || ''], takes:['',''], form:'Creative brief' };
  const {ids,takes,form} = draft?.ids.every(id => sources.some(s => s.id === id)) ? draft : fallback;
  function change(index: number, key: 'ids'|'takes', value: string) {
    const next: SpliceDraft = { ids:[...ids],takes:[...takes],form };
    next[key][index] = value;
    if (key === 'ids') next.takes[index] = '';
    onDraft(next);
  }
  const needed = Math.max(0, 2 - sources.length);
  const incoming = pasted.slice(0,needed).map(s => s.trim());
  const pair = ids.map(id => sources.find(n => n.id === id));
  const ready = pair.every(Boolean) && ids[0] !== ids[1] && takes.every(s => s.trim());
  const brief = [`# ${form}: source brief`, '## Carry forward',
    takes.map((detail,i) => `- ${detail.trim()} [${i ? 'B' : 'A'}]`).join('\n'),
    ...pair.map((n,i) => `## Source ${i ? 'B' : 'A'}\n${n?.text || ''}\n\nNode: ${n?.id || ''}`)].join('\n\n');
  const prompt = `Write a finished ${form.toLowerCase()} using the specified detail from each source. Deliver a third direction, not a comparison.\n\n${brief}`;
  return <div className="ws-splice"><header className="ws-view-heading"><h2>Splice</h2><span>Composition studio</span></header>
    {needed ? <form className="ws-import" onSubmit={e => { e.preventDefault(); if (!busy && incoming.every(Boolean)) onImport(incoming); }}>
      <h3>Bring your own sources</h3>
      {sources.length === 1 && <p>First source: {sources[0].text.split('\n')[0]}</p>}
      {incoming.map((_,i) => <label key={i}>Source {i + sources.length === 0 ? 'A' : 'B'}<textarea value={pasted[i]} maxLength={12000} placeholder="Paste a note, excerpt, or existing direction" onChange={e => setPasted(pasted.map((s,j) => j === i ? e.target.value : s))}/></label>)}
      <footer><button className="ws-primary" disabled={busy || !incoming.every(Boolean)}>Add to exploration</button><small>Saved on this device. No model call.</small></footer>
    </form> : <>
      <div className="ws-splice-inputs">{pair.map((n,i) => <section key={i}>
        <label><span className="ws-mono">SOURCE {i ? 'B' : 'A'}</span><select disabled={busy} aria-label={`Source ${i ? 'B' : 'A'}`} value={ids[i] || ''} onChange={e => change(i,'ids',e.target.value)}>{sources.map(s => <option key={s.id} value={s.id} disabled={s.id === ids[1-i]}>{s.text.split('\n')[0].slice(0,100)}</option>)}</select></label>
        <blockquote>{n?.text}</blockquote><label>What to carry forward<textarea disabled={busy} value={takes[i]} onChange={e => change(i,'takes',e.target.value)} placeholder={i ? 'A constraint, contrast, or technique...' : 'A detail worth keeping...'} /></label>
      </section>)}</div>
      <div className="ws-splice-output"><GitMerge size={22}/><label>Output format<select disabled={busy} aria-label="Output format" value={form} onChange={e => onDraft({ids,takes,form:e.target.value})}>{['Creative brief','Experiment plan','Design specification','Story treatment'].map(s => <option key={s}>{s}</option>)}</select></label></div>
      <footer><button className="ws-button" disabled={!ready} onClick={() => downloadMarkdown('dreamcatcher-splice.md',brief)}><Download size={14}/> Export source brief</button>{modelConfigured ? <button className="ws-primary" disabled={!ready || busy} onClick={() => onDevelop(prompt,{ids,takes,form})}>Develop with model <ArrowUpRight size={14}/></button> : <button className="ws-primary" disabled={!ready} onClick={() => downloadMarkdown('dreamcatcher-prompt.md',prompt)}>Export model prompt <Download size={14}/></button>}</footer>
      <details className="ws-return"><summary>Bring back a finished result</summary><label>Result text<textarea value={result} maxLength={24000} onChange={e => setResult(e.target.value)} /></label><button className="ws-button" disabled={busy || !ready || !result.trim()} onClick={() => {onResult(result.trim(),{ids,takes,form});setResult('');}}>Save linked result</button></details>
    </>}
  </div>;
}
