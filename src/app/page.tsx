import { Workspace } from '@/components/workspace/Workspace';
import './bredren-tokens.css';
import './workspace.css';
import Canvas from './canvas/page';
import { ExplorationCanvas } from '@/components/workspace/ExplorationCanvas';
import './exploration.css';
import { DepthCanvas } from '@/components/canvas/DepthCanvas';
import './depth.css';

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  return params.greenland ? <Canvas /> : params.workspace ? <Workspace modelConfigured={Boolean(process.env.OPENROUTER_API_KEY?.trim())} /> : params.cards ? <ExplorationCanvas /> : <DepthCanvas />;
}
