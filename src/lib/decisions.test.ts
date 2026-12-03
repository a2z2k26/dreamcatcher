import { describe, expect, it } from 'vitest';
import { decisionMarkdown, emptyNotes, recordDecision, shortlist } from './decisions';
import type { GraphNode } from '@/types/graph';
const node: GraphNode = { id: 'a', role: 'ai', type: 'message', text: 'Test with a small cohort.', label: 'Cohort', parentId: null, timestamp: 1, metadata: {} };
describe('decision workflow', () => {
  it('toggles snapshots without duplicates', () => { const pinned = shortlist([], node); expect(pinned[0].text).toBe(node.text); expect(shortlist(pinned, node)).toEqual([]); });
  it('bounds comparisons', () => { expect(() => shortlist(['b','c','d','e'].map(id => ({id,text:id})), node)).toThrow('four'); });
  it('requires a source and reasoning', () => {
    expect(() => recordDecision('Launch', emptyNotes(), 'a', 'Because')).toThrow('Choose');
    expect(() => recordDecision('Launch', { ...emptyNotes(), candidates: shortlist([], node) }, 'a', ' ')).toThrow('reasoning');
  });
  it('preserves evidence when the shortlist changes', () => {
    const notes = { ...emptyNotes(), objective: 'Choose a launch', criteria: 'Lower cost', candidates: shortlist([], node) };
    const d = recordDecision('Launch', notes, 'a', 'Lower risk'); notes.candidates[0].text = 'Edited';
    expect(d.choice.text).toBe(node.text); expect(decisionMarkdown(d)).toContain('Lower risk');
    notes.criteria = 'Changed';
    expect(d.criteria).toBe('Lower cost');
    expect(decisionMarkdown(d)).toContain('Source: Unspecified / node a');
  });
});
