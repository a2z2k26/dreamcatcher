import type { GraphNode } from '@/types/graph';

export function compositionMarkdown(result: GraphNode, nodes: readonly GraphNode[]): string {
  const info = result.metadata.composition;
  if (!info) throw new Error('Not a composition');
  const provenance = info.origin === 'external' ? 'Pasted result; authorship not verified' : info.origin === 'mock' ? 'Mock response; not a live generation' : result.metadata.model || 'Model response';
  const sources = info.sourceIds.map((id,i) => {
    const node = nodes.find(n => n.id === id);
    return `## Source ${i ? 'B' : 'A'}\nCarry forward: ${info.takes[i]}\n\n${node?.text ?? '[Source no longer in this exploration]'}\n\nNode: ${id}`;
  });
  return [`# ${info.format}`, result.text, `Origin: ${provenance}\nResult: ${result.id}`,...sources].join('\n\n');
}

export function downloadMarkdown(name:string,text:string) {
  const url = URL.createObjectURL(new Blob([text], { type:'text/markdown' }));
  const link = document.createElement('a'); link.href=url; link.download=name; link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
