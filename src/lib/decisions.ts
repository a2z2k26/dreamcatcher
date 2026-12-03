import type { GraphNode } from '@/types/graph';

export interface Candidate { id: string; text: string; model?: string }
export interface StudySnapshot { id: string; name: string; text: string; model: string }
export interface Finding { studies?: StudySnapshot[]; runId: string; sourceId: string; source: string; reviewer: string; text: string }
export interface Decision { finding?: Finding; id: string; title: string; objective: string; criteria: string; choice: Candidate; rationale: string; alternatives: Candidate[]; createdAt: number }
export interface SpliceDraft { ids: [string,string]; takes: [string,string]; form: string }
export interface ExplorationNotes { splice?: SpliceDraft; finding?: Finding; objective: string; criteria: string; candidates: Candidate[]; decision: Decision | null }
export const emptyNotes = (): ExplorationNotes => ({ objective: '', criteria: '', candidates: [], decision: null });

export function shortlist(candidates: Candidate[], node: GraphNode): Candidate[] {
  if (candidates.some(c => c.id === node.id)) return candidates.filter(c => c.id !== node.id);
  if (candidates.length >= 4) throw new Error('Compare up to four alternatives. Remove one before adding another.');
  if (!node.text.trim()) throw new Error('Wait for a response before adding it.');
  return [...candidates, { id: node.id, text: node.text, model: node.metadata.model }];
}
export function recordDecision(title: string, notes: ExplorationNotes, choiceId: string, rationale: string): Decision {
  const choice = notes.candidates.find(c => c.id === choiceId);
  if (!choice) throw new Error('Choose an alternative first.');
  if (!rationale.trim()) throw new Error('Add your reasoning before recording the decision.');
  return { ...(notes.finding ? {finding:structuredClone(notes.finding)} : {}), id: crypto.randomUUID(), title, objective: notes.objective, criteria: notes.criteria, choice: { ...choice }, rationale: rationale.trim(), alternatives: notes.candidates.filter(c => c.id !== choiceId).map(c => ({ ...c })), createdAt: Date.now() };
}
export function decisionMarkdown(d: Decision): string {
  const source = (c: Candidate) => `${c.text}\n\nSource: ${c.model || 'Unspecified'} / node ${c.id}`;
  const studies = d.finding?.studies?.map(s => `### ${s.name}\n${s.text}\n\nSource: ${s.model} / study ${s.id}`).join('\n\n');
  return `# ${d.title}\n\n## Objective\n${d.objective || 'Not recorded.'}\n\n## Criteria\n${d.criteria || 'Not recorded.'}\n\n## Decision\n${source(d.choice)}\n\n## Reasoning\n${d.rationale}${d.finding ? `\n\n## Supporting synthesis\n${d.finding.text}\n\nReviewer: ${d.finding.reviewer}\nSource: ${d.finding.source} (node ${d.finding.sourceId})\nReview: ${d.finding.runId}${studies ? `\n\n## Reviewed studies\n${studies}` : ''}` : ''}\n\n## Alternatives considered\n${d.alternatives.map((c, i) => `### Alternative ${i + 1}\n${source(c)}`).join('\n\n') || 'None recorded.'}\n\nRecorded ${new Date(d.createdAt).toISOString()}\n`;
}
