'use client';
import { create } from 'zustand';
import { z } from 'zod';
import type { ExplorationNotes } from '@/lib/decisions';
const KEY = 'dreamcatcher-decisions-v1';
const candidate = z.object({ id: z.string(), text: z.string(), model: z.string().optional() });
const study = z.object({ id:z.string(), name:z.string(), text:z.string(), model:z.string() });
const finding = z.object({ studies: z.array(study).optional(), runId:z.string(), sourceId:z.string(), source:z.string(), reviewer:z.string(), text:z.string() }).optional();
const pair = z.tuple([z.string(), z.string()]);
const splice = z.object({ ids: pair, takes: pair, form:z.string() }).optional();
const schema = z.record(z.string(), z.object({ splice, finding, objective: z.string(), criteria: z.string(), candidates: z.array(candidate).max(4), decision: z.object({ finding, id: z.string(), title: z.string(), objective: z.string().default(''), criteria: z.string().default(''), choice: candidate, rationale: z.string(), alternatives: z.array(candidate).max(4), createdAt: z.number() }).nullable() }));
interface State { records: Record<string, ExplorationNotes>; ready: boolean; error: string | null; hydrate: () => void; update: (id: string, notes: ExplorationNotes) => boolean }
export const useDecisionStore = create<State>((set, get) => ({
  records: {}, ready: false, error: null,
  hydrate: () => {
    if (get().ready) return;
    try { const saved = localStorage.getItem(KEY); set({ records: saved ? schema.parse(JSON.parse(saved)) : {}, ready: true }); }
    catch { set({ ready: false, error: 'Decision storage could not be read. Existing data has not been overwritten.' }); }
  },
  update: (id, notes) => {
    if (!get().ready) return false;
    const records = { ...get().records, [id]: notes };
    try { localStorage.setItem(KEY, JSON.stringify(records)); set({ records, error: null }); return true; }
    catch { set({ error: 'Could not save locally. Free some browser storage and try again.' }); return false; }
  },
}));
