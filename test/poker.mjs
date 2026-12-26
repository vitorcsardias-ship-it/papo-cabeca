import {score,cat,handName,Table,decide,VAL} from '../public/poker.js'; import assert from 'assert';
const C=s=>s.split(' ').map(t=>VAL.indexOf(t.slice(0,-1))*4+'cdhs'.indexOf(t.slice(-1)));
const c=s=>cat(score(C(s)));
[['Ah Kh Qh Jh 10h 2c 3d',8],['Ah 2h 3h 4h 5h Kc Kd',8],['9c 9d 9h 9s 2c 3d 4h',7],['9c 9d 9h 4s 4c 3d 3h',6],['9c 9d 9h 4s 4c 4d 3h',6],['Ah 9h 7h 3h 2h Kc Kd',5],['Ac 2d 3h 4s 5c Kd Kh',4],['10c Jd Qh Ks Ac 2d 3h',4],['Qc Kd Ah 2s 3c 9d 7h',0],['8c 8d 8h 4s 2c Kd Ah',3],['8c 8d 4h 4s Kc Kd Ah',2],['8c 8d 4h Js 2c Kd Ah',1]].forEach(([h,k])=>assert.equal(c(h),k,h));
assert(score(C('8c 8d 4h 4s Kc Kd Ah'))===score(C('8h 8s Kh Ks Ac 2d 3h')));
assert(score(C('Ac 2d 3h 4s 5c'))<score(C('2d 3h 4s 5c 6c')));
for(const h of ['Ac 9d 7h 5s 2c','8c 9d 7h 5s 2c','8c 8d 7h 5s 2c','Ah Kh Qh Jh 10h','6c 6d 6h Ks Kc'])console.log(handName(score(C(h))));
// potes paralelos: 50 / 100 / 200 com o menor stack ganhando
{const T=new Table(['a','b','c'],0);T.board=C('2c 3d 9h Js Kc');[[50,'As Ad'],[100,'Ks Qd'],[200,'9s 8d']].forEach(([t,h],i)=>Object.assign(T.p[i],{total:t,cards:C(h),fold:false}));T.dealer=0;const r=T.finish();assert.deepEqual(r.win,{0:150,1:100,2:100})}
// torneios inteiros: fichas nunca somem, e ninguém trava
const P=[[.85,.35,.1],[.55,.8,.45],[.35,.7,.95],[.1,.15,.1],[.6,.5,.35],[.25,.95,.6],[.3,.6,.7]].map(([firme,bravo,blefe])=>({firme,bravo,blefe}));
const wins=Array(7).fill(0);let hands=0,show=0,maxH=0;
for(let g=0;g<70;g++){const n=2+g%6;const ids=[0,1,2,3,4,5,6].sort(()=>Math.random()-.5).slice(0,n);const T=new Table(ids,500);let h=0;
 while(T.p.filter(p=>p.stack>0).length>1){const lv=Math.floor(h/6);T.sb=5*2**Math.min(lv,8);T.bb=T.sb*2;T.start();h++;let k=0;
  while(T.phase!=='end'){assert(k++<400,'travou');if(T.phase==='deal')T.deal();else{const d=decide(T,T.turn,P[T.p[T.turn].id]);T.act(d.type,d.to)}
   assert.equal(T.pot+T.p.reduce((s,p)=>s+p.stack,0),500*n);assert(T.p.every(p=>p.stack>=0))}
  if(T.finish().show)show++;hands++;assert.equal(T.p.reduce((s,p)=>s+p.stack,0),500*n)}
 maxH=Math.max(maxH,h);wins[T.p.find(p=>p.stack>0).id]++}
console.log('ok',{hands,porTorneio:hands/70|0,maxH,showdown:(show/hands).toFixed(2),wins});
