import { describe, expect, it } from 'vitest';
import { automaticCandidate, clipRange, exportExploration, finishRuns, initialExploration, startRun } from './exploration';

describe('canvas exploration', () => {
  it('clips inclusive endpoints without sibling branches', () => {
    const turns = [...initialExploration.turns];
    turns.splice(3, 0, { id: 'other', path: 'other', role: 'you', text: 'Unrelated' });
    expect(clipRange(turns, 't3', 't4', 'Local story', 'c').turns.map(t => t.id)).toEqual(['t3','t4']);
    expect(() => clipRange(turns, 't4', 't3', '', 'c')).toThrow();
    expect(() => clipRange(turns, 't3', 'other', '', 'c')).toThrow();
  });
  it('save performs no run and snapshots the original passage', () => {
    const clip = clipRange(initialExploration.turns, 't3', 't4', 'Local story', 'c');
    expect(clip.status).toBe('saved');
    expect(clip.turns[0]).not.toBe(initialExploration.turns[2]);
  });
  it('enforces budget, avoids duplicate runs, returns evidence to original clip', () => {
    const clip = clipRange(initialExploration.turns, 't3', 't4', 'Local story', 'c');
    const state = { ...initialExploration, clips: [clip], limit: 1 };
    const running = startRun(state, 'c', 'archive', 100);
    expect(running.runs).toBe(1);
    expect(startRun(running, 'c', 'archive', 100)).toBe(running);
    expect(finishRuns(running, 200)).toBe(running);
    const done = finishRuns(running, 7000);
    expect(done.clips[0].result?.sourceId).toBe('festival-1973');
    expect(done.turns).toBe(state.turns);
    expect(exportExploration(done)).toContain('https://www.sfblues.com/archives/1973/');
  });
  it('does not complete paused jobs or invent relevance for unrelated clips', () => {
    const clip = clipRange([{ id:'a', role:'you', path:'main', text:'Design a database schema' }], 'a', 'a', 'Database', 'c');
    const run = startRun({ ...initialExploration, clips:[clip] }, 'c', 'archive', 0);
    const paused = { ...run, clips: run.clips.map(c => ({ ...c, status: 'paused' as const })) };
    expect(finishRuns(paused, 9000)).toBe(paused);
    expect(finishRuns(run, 9000).clips[0].result?.sourceId).toBeUndefined();
  });
  it('only matches direction language for the prototype automatic trigger', () => {
    expect(automaticCandidate('Let’s focus on the clubs for now')).toBe(true);
    expect(automaticCandidate('Who played there?')).toBe(false);
  });
  it('exports original paths and decision provenance together', () => {
    const output = exportExploration({ ...initialExploration, decisions: [{ id: 'd1', clipIds: ['c1', 'c2'], action: 'stay', rationale: 'Keep the original structure.', targetId: 't3', timestamp: 0 }] });
    expect(output).toContain(initialExploration.turns[0].text);
    expect(output).toContain('Path: main');
    expect(output).toContain('Target: t3');
    expect(output).toContain('Clips: c1, c2');
    expect(output).toContain('Keep the original structure.');
    expect(output.match(/# Decisions/g)).toHaveLength(1);
  });
});
