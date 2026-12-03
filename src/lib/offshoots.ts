export interface OffshootRun {
  id: string;
  sessionId: string;
  sourceId: string;
  sourceText: string;
  createdAt: number;
  branches: { id: string; name: string; text: string; model: string }[];
  synthesis: string;
  reviewer: string;
  scope: string;
}

const KEY = 'dreamcatcher-offshoots-v1';
export function readOffshoots(): OffshootRun[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value.filter(run => typeof run?.id === 'string' && typeof run?.sessionId === 'string') : [];
  } catch { return []; }
}
export function saveOffshoot(run: OffshootRun): OffshootRun[] {
  const runs = [run, ...readOffshoots()].slice(0, 50);
  localStorage.setItem(KEY, JSON.stringify(runs));
  return runs;
}
