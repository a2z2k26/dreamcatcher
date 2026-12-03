export type Turn = { id: string; role: 'you' | 'note'; text: string; path: string; sourceId?: string };
export type Source = { id: string; title: string; url: string; excerpt: string; origin: string };
export type Clip = { id: string; title: string; turns: Turn[]; automatic: boolean; skill: Skill; status: 'saved' | 'running' | 'paused' | 'ready'; due?: number; result?: Finding };
export type Finding = { title: string; observation: string; inference: string; caveat: string; sourceId?: string; disposition: 'unread' | 'kept' | 'deferred' | 'dismissed'; studies: string[] };
export type Skill = 'archive' | 'challenge' | 'editorial';
export type Decision = { id:string; clipIds:string[]; action:'stay'|'borrow'|'redirect'; rationale:string; targetId:string; timestamp:number };
export type Exploration = { turns: Turn[]; clips: Clip[]; sources: Source[]; auto: boolean; limit: number; runs: number; decisions?:Decision[] };
export const skills: Record<Skill, { name: string; question: string }> = {
  archive: { name: 'Archival research', question: 'What does the source establish, and what remains unproven?' },
  challenge: { name: 'Counterpoint', question: 'Which assumption deserves a second look?' },
  editorial: { name: 'Editorial synthesis', question: 'What belongs in the article, and what deserves its own piece?' },
};
export const initialExploration: Exploration = {
  auto: false, limit: 3, runs: 0, clips: [],
  sources: [{ id: 'festival-1973', title: 'San Francisco Blues Festival / 1973', url: 'https://www.sfblues.com/archives/1973/', origin: 'Festival archive · curated demo source', excerpt: 'The festival archive lists U.C. Extension as the location and names performers including Jimmy McCracklin, Charlie Musselwhite, K.C. Douglas, and Luther Tucker.' }],
  turns: [
    { id: 't1', role: 'you', path: 'main', text: 'I want to write about the San Francisco blues scene in the 1970s. Who gets remembered, and who gets left out?' },
    { id: 't2', role: 'note', path: 'main', text: 'An editorial question: tell the story through visiting stars, local working musicians, or the places that connected them. Each approach needs its own evidence.' },
    { id: 't3', role: 'you', path: 'main', text: 'B.B. King could give readers a familiar entry point. But I do not want his fame to stand in for the local scene.' },
    { id: 't4', role: 'note', path: 'main', text: 'Keep B.B. King as a possible opening, not a conclusion. Check a period lineup before deciding whose stories carry the article.' },
    { id: 't5', role: 'you', path: 'main', text: 'Let’s follow the clubs and their audiences for now. The question about local musicians is worth keeping alive.' },
    { id: 't6', role: 'note', path: 'main', text: 'Working outline: the room, the musicians, the audience. Leave the opening undecided until the evidence gives it a shape.' },
  ],
};
export function clipRange(turns: Turn[], start: string, end: string, title: string, id: string): Clip {
  const first = turns.find(t => t.id === start);
  if (!first) throw new Error('Choose a beginning.');
  const path = turns.filter(t => t.path === first.path);
  const a = path.findIndex(t => t.id === start), b = path.findIndex(t => t.id === end);
  if (b < a) throw new Error('The end must follow the beginning on the same path.');
  return { id, title: title.trim() || 'Untitled passage', turns: path.slice(a, b + 1).map(t => ({ ...t })), automatic: false, skill: 'archive', status: 'saved' };
}
export function startRun(state: Exploration, id: string, skill: Skill, now: number): Exploration {
  const clip = state.clips.find(c => c.id === id);
  if (!clip || clip.status === 'running' || clip.result || state.runs >= state.limit) return state;
  return { ...state, runs: state.runs + 1, clips: state.clips.map(c => c.id === id ? { ...c, skill, status: 'running', due: now + 6500 } : c) };
}
export function replayFinding(clip: Clip): Finding {
  const relevant = /B\.B\.|blues|musician|festival/i.test(clip.turns.map(t => t.text).join(' '));
  const common = { disposition: 'unread' as const, caveat: 'Curated replay, not live research. A festival listing is not a complete account of the city, or proof of an individual performance.' };
  if (!relevant) return { ...common, title: 'No supported finding in this replay', observation: 'The demo source does not establish a connection to this passage.', inference: 'Keep the current direction. Add relevant source material before investigating further.', studies: ['Relevance check: no supported connection.', 'Counterpoint: do not apply a blues-history source to an unrelated question.'] };
  if (clip.skill === 'editorial') return { ...common, sourceId: 'festival-1973', title: 'Give the local lineup its own paragraph', observation: 'The 1973 archive names several musicians rather than centering a single star.', inference: 'Try an opening built around a local ensemble, retaining B.B. King as a possible point of contrast.', studies: ['Structure study: a lineup can anchor a scene, but not supply its atmosphere.', 'Scope study: separate documented names from a proposed narrative opening.'] };
  return { ...common, sourceId: 'festival-1973', title: clip.skill === 'challenge' ? 'A famous name is not evidence of a local scene' : 'A local lineup changes the opening question', observation: 'The 1973 festival archive names Jimmy McCracklin, Charlie Musselwhite, K.C. Douglas, and Luther Tucker among its performers.', inference: 'Investigate these musicians before deciding whether B.B. King should carry the opening. This supports an alternate research path, not a conclusion about his influence.', studies: ['Archive study: the official archive provides named leads and a location.', 'Counterpoint study: absence from this lineup cannot establish absence from the city or scene.'] };
}
export function finishRuns(state: Exploration, now: number): Exploration {
  if (!state.clips.some(c => c.status === 'running' && (c.due || Infinity) <= now)) return state;
  return { ...state, clips: state.clips.map(c => c.status === 'running' && (c.due || Infinity) <= now ? { ...c, status: 'ready', result: replayFinding(c) } : c) };
}
export function automaticCandidate(text: string) { return /\b(let.s|choose|follow|focus|instead|for now|go with)\b/i.test(text); }
export function exportExploration(state: Exploration) {
  const paths = [...new Set(state.turns.map(t => t.path))].map(path => `## Path: ${path}\n\n` + state.turns.filter(t => t.path === path).map(t => `### ${t.id} / ${t.role}\n${t.text}${t.sourceId ? `\nSource: ${t.sourceId}` : ''}`).join('\n\n'));
  const clips = state.clips.map(c => `## ${c.title} (${c.id})\n\n${c.turns.map(t => `${t.id} / ${t.role}: ${t.text}`).join('\n\n')}\n\n${c.result ? `Finding (${c.result.disposition}): ${c.result.title}\n\nObservation: ${c.result.observation}\n\nInference: ${c.result.inference}\n\nLimit: ${c.result.caveat}\n\n${state.sources.find(s => s.id === c.result?.sourceId)?.url || 'No supporting source'}` : 'Saved; no finding.'}`);
  const sources = state.sources.map(s => `## ${s.title} (${s.id})\n${s.url}\n${s.origin}\n${s.excerpt}`);
  const decisions = (state.decisions || []).map(d => `## ${d.action} (${d.id})\n${d.rationale}\nTarget: ${d.targetId}\nClips: ${d.clipIds.join(', ')}\nRecorded: ${new Date(d.timestamp).toISOString()}`);
  return ['# Dreamcatcher exploration', 'Prototype replay. No live research or paid calls.', '# Conversation paths', ...paths, '# Saved passages', ...clips, '# Sources', ...sources, '# Decisions', ...decisions].join('\n\n');
}
