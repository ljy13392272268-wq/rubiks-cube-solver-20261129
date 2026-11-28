import { readFileSync } from 'node:fs';
import { Cube } from './baseline-run/cube.mjs';
import { initTables, solve } from './baseline-run/twophase.mjs';
const K = process.env.HOME + '/workspace/makefun/kits-new/x/rubiks-full/rubiks-cube-solver-01-run-20261129-kit';
const pars = {i001:14,i002:15,i003:14,i004:14,i005:16,i006:14,i007:14,i008:15,i009:16,i010:15};
const cubes = {};
for (let i=1;i<=10;i++){ const id='i'+String(i).padStart(3,'0'); cubes[id]=Cube.fromFacelets(readFileSync(`${K}/practice/input/${id}/cube.txt`,'utf8').trim()); }
initTables();
const pts=(id,len)=> len===null?0:200+800*Math.min(1,pars[id]/len)**2;
// A: per-cube cost of first:true max19, cap 50M
console.log('--- A: first max19 cap50M per cube ---');
for(const id of Object.keys(cubes)){
  const t=Date.now(); const r=solve(cubes[id], {maxLength:19, first:true, nodes:50_000_000});
  console.log(id, 'len', r.moves?r.moves.length:null, 'nodes', r.nodes, 'ms', Date.now()-t);
}
// B: fallback chain: first max20, then best max20 nodes10M, keep shorter
console.log('--- B: first max20 + best max20 nodes10M ---');
const lens={}; let tot=0;
for(const id of Object.keys(cubes)){
  const t=Date.now();
  const a=solve(cubes[id], {maxLength:20, first:true});
  let best=a.moves?a.moves.length:null, bn=a.nodes;
  const b=solve(cubes[id], {maxLength:20, nodes:10_000_000});
  if(b.moves && (best===null || b.moves.length<best)){ best=b.moves.length; }
  bn+=b.nodes; tot+=bn;
  lens[id]=best;
  console.log(id, 'best', best, 'nodes', bn, 'ms', Date.now()-t);
}
let s=0; for(const id of Object.keys(lens)) s+=pts(id,lens[id]);
console.log('B lens', JSON.stringify(lens), 'score', Math.round(s/10*1000), 'totalNodes', tot);
