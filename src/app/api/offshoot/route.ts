import OpenAI from 'openai';
import { z } from 'zod';
import { createRateLimiter } from '@/lib/rate-limit';

const input = z.object({
  source: z.string().trim().min(10).max(3000),
  objective: z.string().max(1000),
  criteria: z.string().max(1000),
});
const limit = createRateLimiter({ capacity: 4, refillPerSecond: 1 / 900 });
const lenses = [
  { id: 'adjacent', name: 'Adjacent possibility', instruction: 'Pursue a plausible neighboring direction. Preserve what the user already committed to. Change only one meaningful variable.' },
  { id: 'contrast', name: 'Contrasting possibility', instruction: 'Pursue a materially different interpretation that may reveal a blind spot. Do not merely paraphrase the source.' },
] as const;

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  let payload: unknown;
  try { payload = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const parsed = input.safeParse(payload);
  if (!parsed.success) return Response.json({ error: 'Invalid exploration source' }, { status: 400 });
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return Response.json({ error: 'Connect OpenRouter to run offshoots. No studies were generated.' }, { status: 503 });
  if (!limit(ip).allowed) return Response.json({ error: 'Offshoot limit reached. Try again later.' }, { status: 429 });

  const { source, objective, criteria } = parsed.data;
  const client = new OpenAI({ baseURL: 'https://openrouter.ai/api/v1', apiKey: key, timeout: 30_000, maxRetries: 0 });
  const context = `Selected path:\n${source}\n\nObjective: ${objective || 'Not stated'}\nCriteria: ${criteria || 'Not stated'}`;
  try {
    const branches = await Promise.all(lenses.map(async lens => {
      const result = await client.chat.completions.create({
        model: 'openai/gpt-4o-mini', max_tokens: 400,
        messages: [
          { role: 'system', content: `You are running one bounded text-only exploration. ${lens.instruction} Return a concrete direction and what it could teach. Make no claims that an image, experiment, or external research was performed.` },
          { role: 'user', content: context },
        ],
      }, { signal: request.signal });
      if (result.choices[0]?.finish_reason !== 'stop') throw new Error('Incomplete study');
      const text = result.choices[0]?.message?.content?.trim();
      if (!text) throw new Error('Empty worker response');
      return { id: lens.id, name: lens.name, text, model: 'openai/gpt-4o-mini' };
    }));
    const review = await client.chat.completions.create({
      model: 'openai/gpt-4o', max_tokens: 500,
      messages: [
        { role: 'system', content: 'Review two text-only exploratory studies against the selected path. State one potentially useful finding and one reversible next move. Cite the study by name. Separate observation from inference. Do not claim an image was made, a real-world result was measured, or independent evidence was found. If neither study adds value, say so.' },
        { role: 'user', content: `${context}\n\n${branches.map(b => `${b.name}:\n${b.text}`).join('\n\n')}` },
      ],
    }, { signal: request.signal });
    if (review.choices[0]?.finish_reason !== 'stop') throw new Error('Incomplete review');
    const synthesis = review.choices[0]?.message?.content?.trim();
    if (!synthesis) throw new Error('Empty review response');
    return Response.json({ branches, synthesis, reviewer: 'openai/gpt-4o', scope: 'Two text studies, one review; no image generation' });
  } catch {
    // Provider errors can include prompt or account details; do not log the payload.
    return Response.json({ error: 'Offshoot run failed. No result was saved.' }, { status: 502 });
  }
}
