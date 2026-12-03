import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {POST} from './route';

const brief = {source:'Portrait of a watch repairer closing her workshop.', objective:'Convey the sitter through her work.', criteria:'Leave the tools legible.'};
const makeRequest = (body:unknown = brief, ip=crypto.randomUUID() as string) => new Request('http://localhost/api/offshoot',{
  method:'POST',headers:{'content-type':'application/json','x-forwarded-for':ip},body:JSON.stringify(body)
});
type Call = { model:string; max_tokens:number; messages:{role:string;content:string}[] };
function intercept(answer:(call:Call)=> {text:string;finish?:string}) {
  const calls:Call[]=[];
  vi.stubGlobal('fetch',vi.fn(async (_url:unknown,init:RequestInit) => {
    const call:Call=JSON.parse(String(init.body));
    calls.push(call);
    const {text,finish='stop'}=answer(call);
    return Response.json({ choices:[{message:{role:'assistant',content:text},finish_reason:finish}] });
  }));
  return calls;
}
beforeEach(()=>vi.stubEnv('OPENROUTER_API_KEY','offline-fixture'));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

describe('bounded offshoot orchestration',()=>{
  it('sends distinct studies of the same brief, then reviews their actual outputs',async()=>{
    const a='A bright gear casts a shadow.', b='The doorway frames the hands.';
    const calls=intercept(c=>({text:c.model==='openai/gpt-4o' ? 'Try both at thumbnail size.' : c.messages[0].content.includes('neighboring') ? a : b}));
    const res=await POST(makeRequest());
    expect(res.status).toBe(200);
    expect(calls.map(c=>[c.model,c.max_tokens])).toEqual([['openai/gpt-4o-mini',400],['openai/gpt-4o-mini',400],['openai/gpt-4o',500]]);
    for(const call of calls) for(const field of Object.values(brief)) expect(call.messages[1].content).toContain(field);
    expect(calls[0].messages[0].content).not.toEqual(calls[1].messages[0].content);
    expect(calls[2].messages[1].content).toContain('Adjacent possibility:\n'+a);
    expect(calls[2].messages[1].content).toContain('Contrasting possibility:\n'+b);
    expect(await res.json()).toMatchObject({branches:[{text:a},{text:b}],synthesis:'Try both at thumbnail size.'});
  });
  it('does not spend on review of a truncated study',async()=>{
    const calls=intercept(()=>({text:'Unfinished hypothesis',finish:'length'}));
    const res=await POST(makeRequest());
    expect(res.status).toBe(502);expect(calls).toHaveLength(2);expect(await res.json()).not.toHaveProperty('synthesis');
  });
  it('never presents an incomplete synthesis as a completed run',async()=>{
    const calls=intercept(c=>({text:'Partial text',finish:c.model==='openai/gpt-4o'?'length':'stop'}));
    const res=await POST(makeRequest());
    expect(res.status).toBe(502);expect(calls).toHaveLength(3);expect(await res.json()).not.toHaveProperty('branches');
  });
  it('sends nothing for an invalid brief or missing credential',async()=>{
    const calls=intercept(()=>({text:'unused'}));
    expect((await POST(makeRequest({...brief,source:'short'}))).status).toBe(400);
    vi.stubEnv('OPENROUTER_API_KEY',' ');
    expect((await POST(makeRequest())).status).toBe(503);
    expect(calls).toHaveLength(0);
  });
  it('stops at the burst limit before making more calls',async()=>{
    const calls=intercept(()=>({text:'A complete response.'}));
    const ip=crypto.randomUUID();
    for(let i=0;i<4;i++) expect((await POST(makeRequest(brief,ip))).status).toBe(200);
    expect((await POST(makeRequest(brief,ip))).status).toBe(429);
    expect(calls).toHaveLength(12);
  });
});
