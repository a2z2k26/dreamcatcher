'use client';

import { useEffect, useRef, useState } from 'react';
import { GitBranch, Sparkles, X } from 'lucide-react';
import type { GraphNode } from '@/types/graph';
import { readOffshoots, saveOffshoot, type OffshootRun } from '@/lib/offshoots';

export interface OffshootHandle { follow: (node: GraphNode) => void }

export function Offshoots({ sessionId, nodes, activeId, objective, criteria, onContinue, handle, onReady, attachedId, onAttach }: {
  onReady: () => void; attachedId?: string; onAttach: (run: OffshootRun) => void;
  sessionId: string | null; nodes: readonly GraphNode[]; activeId: string | null; objective: string; criteria: string;
  onContinue: (sourceId: string, text: string) => void; handle: React.RefObject<OffshootHandle | null>;
}) {
  const [enabled, setEnabled] = useState(false);
  const [runs, setRuns] = useState<OffshootRun[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const sessionRef = useRef(sessionId);
  useEffect(() => { setRuns(readOffshoots()); }, []);
  useEffect(() => { sessionRef.current = sessionId; abort.current?.abort(); setPending(null); setError(''); }, [sessionId]);
  useEffect(() => () => abort.current?.abort(), []);

  async function explore(node: GraphNode) {
    if (!sessionId || abort.current || node.text.trim().length < 10) return;
    const sourceSession = sessionId;
    const controller = new AbortController();
    abort.current = controller; setPending(node.id); setError('');
    try {
      const response = await fetch('/api/offshoot', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ source: node.text.slice(0,3000), objective: objective.slice(0,1000), criteria: criteria.slice(0,1000) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Offshoot run failed.');
      if (sessionRef.current !== sourceSession || controller.signal.aborted) return;
      const run: OffshootRun = {
        id: crypto.randomUUID(), sessionId: sourceSession, sourceId: node.id, sourceText: node.text,
        createdAt: Date.now(), branches: result.branches, synthesis: result.synthesis,
        reviewer: result.reviewer, scope: result.scope,
      };
      setRuns(saveOffshoot(run));
      onReady();
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally { if (abort.current === controller) { abort.current = null; setPending(null); } }
  }

  handle.current = { follow: node => { if (enabled) void explore(node); } };
  const current = runs.filter(run => run.sessionId === sessionId);
  return <div className="ws-offshoots">
    <div className="ws-view-heading"><h2>Offshoots</h2><span>{current.length} completed</span></div>
    <div className="ws-offshoot-control">
      <div><strong>Explore alongside</strong><p>2 studies · 1 review · text only</p></div>
      <label className="ws-switch"><input aria-label="Explore alongside" type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /><span>{enabled ? 'On' : 'Off'}</span></label>
    </div>
    <div className="ws-offshoot-source"><span className="ws-mono">CURRENT PATH</span><p>{nodes.find(n => n.id === activeId)?.text.split('\n')[0].slice(0, 180) || 'Choose a source below'}</p></div>
    <div className="ws-offshoot-start"><span className="ws-mono">EXPLORE FROM</span>{nodes.filter(n => n.text.trim().length >= 10).slice(-8).reverse().map(n => <button key={n.id} className="ws-button" disabled={!!pending} onClick={() => void explore(n)}><GitBranch size={14} />{n.text.split('\n')[0].slice(0, 66)}</button>)}</div>
    {pending && <div className="ws-offshoot-pending" role="status"><Sparkles size={15} /> Exploring two paths, then reviewing... <button className="ws-icon" title="Stop offshoots" onClick={() => abort.current?.abort()}><X size={14} /></button></div>}
    {error && <div className="ws-error" role="alert">{error}</div>}
    {current.map(run => <article className="ws-offshoot-run" key={run.id}>
      <header><span className="ws-mono">FIELD NOTE / {String(current.length-current.indexOf(run)).padStart(2,'0')}</span><time>{new Date(run.createdAt).toLocaleDateString()}</time></header>
      <div className="ws-offshoot-review"><h3>Synthesis</h3><p>{run.synthesis}</p><small>{run.reviewer} · {run.scope}</small><footer><button className="ws-button" disabled={attachedId === run.id} onClick={() => onAttach(run)}>{attachedId === run.id ? 'Attached to decision brief' : attachedId ? 'Replace attached finding' : 'Attach to decision brief'}</button></footer></div>
      <details className="ws-source-detail"><summary>Source · {run.sourceText.split('\n')[0].slice(0,80)}</summary><p>{run.sourceText}</p></details>
      <div className="ws-offshoot-branches">{run.branches.map(b => <section key={b.id}><span className="ws-mono">{b.name} · {b.model}</span><p>{b.text}</p><button className="ws-button" onClick={() => onContinue(run.sourceId, b.text)}>Continue from study <GitBranch size={13} /></button></section>)}</div>
    </article>)}
  </div>;
}
