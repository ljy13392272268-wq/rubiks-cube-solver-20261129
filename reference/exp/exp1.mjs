import { readFileSync } from 'node:fs';
import { Cube } from './baseline-run/cube.mjs';
import { initTables, solve } from './baseline-run/twophase.mjs';
const K = process.env.HOME + '/workspace/makefun/kits-new/x/rubiks-full/rubiks-cube-solver-01-run-20261129-kit';
const pars = {i001:14,i002:15,i003:14,i004:14,i005:16,i006:14,i007:14,i008:15,i009:16,i010:15};
const cubes = {};
for (let i=1;i<=10;i++){ const id='i'+String(i).padStart(3,'0'); cubes[id]=Cube.fromFacelets(readFileSync(`${K}/practice/input/${id}/cube.txt`,'utf8').trim()); }
const t0=Date.now(); initTables(); console.log('initTables ms', Date.now()-t0);
const score=(lens)=>{ let s=0; for(const [id,len] of Object.entries(lens)){ const par=pars[id]; s+= len===null?0:200+800*Math.min(1,par/len)**2; } return Math.round(s/10*1000); };
function run(label, opts){
  const lens={}; let nodes=0; const t=Date.now();
  for(const id of Object.keys(cubes)){
    const r=solve(cubes[id], opts);
    lens[id]= r.moves? r.moves.length : null; nodes+=r.nodes;
  }
  console.log(label, 'lens', JSON.stringify(lens), 'score', score(lens), 'nodes', nodes, 'ms', Date.now()-t);
}
// baseline-equivalent first:true
run('first max22', {maxLength:22, first:true});
run('first max20', {maxLength:20, first:true});
run('best max20 nodes200k', {maxLength:20, nodes:200000});
run('best max20 nodes1M', {maxLength:20, nodes:1000000});
run('best max21 nodes1M', {maxLength:21, nodes:1000000});
