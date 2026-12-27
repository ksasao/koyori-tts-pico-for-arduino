// SPDX-License-Identifier: Apache-2.0
// KYR4 (996バイト) のモデルから src/koyori_tables.h を作る: node extras/tools/gentables.mjs
import fs from 'node:fs';
const root=new URL('../../',import.meta.url),bin=fs.readFileSync(new URL('extras/model/koyori_kyr4.bin',root));
const {exp,round,cos,PI,tanh,log2,min,max,abs}=Math,L=(n,f)=>Array.from({length:n},(_,i)=>f(i)),clip=(x,a,b)=>max(a,min(b,x));
if(bin.length!==996||bin.toString('latin1',0,4)!=='KYR4')throw Error('KYR4ではありません');
// ---- モデルの読み出し: 量子化スケール (半精度) 10個と、4bit値 1944個 ----
let k=0;const half=u=>(1+(u&1023)/1024)*2**((u>>10)-15);
const [E,W,B,R,C,O,Z,P,Q,T]=[560,288,16,256,16,608,38,144,6,12].map((n,i)=>({s:half(bin.readUInt16LE(4+2*i)),w:L(n,()=>{const v=bin[24+(k>>1)]>>(k&1)*4&15;k++;return v-8})}));
const o=[`// SPDX-License-Identifier: LicenseRef-Koyori-Model-2.0
// extras/tools/gentables.mjs が生成。編集しないこと。
// Koyori-TTS Pico F_Color のモデル (4bit値を1バイトに展開し、列優先に並べ替えたもの) と計算用の数表
#pragma once
#include <avr/pgmspace.h>
#include <stdint.h>`];
let size=0;const put=(t,n,a)=>{size+=a.length*(t.includes('16')?2:1);const r=[];for(let i=0;i<a.length;i+=20)r.push(' '+a.slice(i,i+20).join(','));o.push(`static const ${t} ${n}[${a.length}] PROGMEM = {\n${r.join(',\n')}};`)};
const col=(M,cols,rows)=>L(cols,j=>rows.map(i=>M.w[i*cols+j])).flat(),seq=n=>L(n,i=>i);
const sel=[0,1,2,3,4,...L(19,i=>6+i)];               // 出力のうち8kHzで使う行
// ---- 重み ----
put('int8_t','EMB',E.w);put('int8_t','WW',col(W,18,seq(16)));put('int8_t','WR',col(R,16,seq(16)));put('int8_t','WO',col(O,16,sel));put('int8_t','WP',col(P,24,seq(6)));put('int8_t','WT',col(T,6,seq(2)));
// ---- バイアス (各層の累算器の単位) ----
put('int16_t','CB',B.w.map(x=>round(x*B.s*128/W.s)));put('int16_t','CC',C.w.map(x=>round(x*C.s*128/R.s)));put('int16_t','CZ',sel.map(i=>round(Z.w[i]*Z.s*128/O.s)));put('int16_t','CQ',Q.w.map(x=>round(x*Q.s*256/P.s)));
// ---- tanh。スケールを表に含める ----
const th=(g,s,lim)=>L(256,i=>clip(round(g*tanh(((i<<24>>24)+.5)*32*s)),-lim,lim));
put('int8_t','TANH1',th(128,W.s/128,127));put('int8_t','TANH2',th(64,R.s/128,127));put('int8_t','TANHP',th(128,P.s/256,127));
// ---- 音素内の位置 (64段階) による係数 ----
const l=p=>exp(-(1+((2*p+1)/64-1))*13/7);
put('int16_t','EF',L(16,e=>round((e-8)*E.s*256)));put('int16_t','TKL',L(64,p=>round(E.s*128*(.35+l(p))*16)));put('int16_t','TAL',L(64,p=>round(.48*l(p)*E.s*128/W.s)));put('int16_t','TA0',L(64,p=>round((1-.48*(l(p)+l(63-p)))*E.s*128/W.s)));put('uint8_t','TL',L(64,p=>round(128*l(p))));
// ---- 音素長と周期 ----
const vu=.36*O.s/128,p0=Math.floor(-3.6/vu/128),p1=Math.ceil(2.8/vu/128);
put('uint8_t','DURT',L(512,i=>clip(round(exp(2.6+.5*(i-256+.5)*128*vu)),2,130)));put('uint16_t','PERT',L(p1-p0+1,i=>round(8000*256/(300*exp(.2*(i+p0+.5)*128*vu)))));
// ---- スペクトル: 125Hz刻みの32点 -> 帯域、補間係数、余弦変換での並び順 ----
const bands=L(32,i=>2010*(13400/2010)**(i/31)-1800),slot={};[...L(16,i=>2*i+1),...L(8,i=>4*i+2),...L(4,i=>8*i+4),8,16,24,32].forEach((f,i)=>slot[f]=i);
put('uint8_t','BINT',L(32,i=>{const f=(i+1)*125;let j=0;while(j<17&&bands[j+1]<f)j++;const g=f>1550?1:0;return [j,clip(round(16*(f-bands[j])/(bands[j+1]-bands[j])),0,15),g,clip(round(16*(g?(f-1550)/2350:(f-350)/1200)),0,15),slot[i+1]]}).flat());
// ---- 対数 (1オクターブ=16) の表 ----
put('uint8_t','LGT',L(65,g=>g?min(255,round(-16*log2(g/64))):255));put('uint8_t','EXPT',L(256,e=>e?min(127,round(127*2**((e-254)/16))):0));put('uint8_t','LCOS',L(128,i=>{const c=abs(cos(PI*i/64));return c<1e-9?0:max(0,round(255+16*log2(c)))}));
o.push(`#define K_TMUL ${round(T.s/128/vu)}`,`#define K_PMIN (${p0})`,`#define K_PMAX ${p1}`);
fs.writeFileSync(new URL('src/koyori_tables.h',root),o.join('\n')+'\n');console.log('src/koyori_tables.h',size,'bytes');
