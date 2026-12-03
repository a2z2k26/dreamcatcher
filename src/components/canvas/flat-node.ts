import { hexPath } from './canvas-geometry';

// SVG adapter for Bredren graph-node-flat. Keep one hit target and the existing graph camera.
export function flatNode(r: number, shape: 'circle'|'branch'|'clip', ai: boolean, state: 'rest'|'hover'|'selected'|'current'|'streaming', range: 'start'|'inside'|'end'|'both'|undefined, icon = '') {
  const ring = (radius:number, attrs:string) => shape==='circle' ? `<circle r="${radius}" ${attrs}/>` :
    `<path d="${shape==='branch'?hexPath(radius):`M0 ${-radius} L${radius} 0 0 ${radius} ${-radius} 0Z`}" ${attrs} stroke-linejoin="round"/>`;
  const selected=state==='selected', current=state==='current', hover=state==='hover';
  const rim=selected?'--t-secondary':current?'--t-subtle':hover?'--e-6':'--e-4';
  let s=range?ring(r+8,'fill="var(--red-100)" opacity=".08"'):'';
  s+=ring(r,`fill="var(${selected||current?'--e-4':hover?'--e-3':'--e-2'})" stroke="var(${rim})" stroke-width="${current?1:1.5}"`);
  if(ai && shape==='circle') for(const factor of [.68,.4]) s+=`<circle r="${r*factor}" fill="none" stroke="var(${rim})" stroke-width="1"/>`;
  if(state!=='streaming') s+=icon || `<circle r="3" fill="var(${current?'--t-primary':selected||hover?'--t-secondary':'--t-ghost'})"/>`;
  if(selected || current || state==='streaming') s+=ring(r+5,`fill="none" stroke="var(${selected?'--t-secondary':'--t-ghost'})" stroke-width="${selected?1.5:1}" ${selected?'':'stroke-dasharray="3 4"'}`);
  const d=r+8, arm=10;
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]].filter(([x,y])=>selected&&!range || (range==='start'||range==='both')&&x===-1&&y===-1 || (range==='end'||range==='both')&&x===1&&y===1);
  if(corners.length) s+=`<path d="${corners.map(([x,y])=>`M${x*(d-arm)} ${y*d}h${x*arm}v${-y*arm}`).join(' ')}" fill="none" stroke="var(--red-100)" stroke-width="1.5"/>`;
  return s;
}
