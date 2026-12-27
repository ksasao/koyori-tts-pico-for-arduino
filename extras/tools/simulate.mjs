// SPDX-License-Identifier: Apache-2.0
// examples/SerialSpeech の実行ファイル をPC上で動かし、D9の出力をWAVにする
//   node extras/tools/simulate.mjs build/SerialSpeech.ino.hex "こんにちわ" out.wav
import fs from 'node:fs';import {AVR,loadHex} from './avrsim.mjs';
const [,,hex,text,out]=process.argv;if(!out){console.error('使い方: node extras/tools/simulate.mjs <hex> <文> <out.wav>');process.exit(1)}
const a=new AVR(loadHex(hex)),lines=()=>a.tx.filter(c=>c===10).length;
a.run(s=>s.tx.length>30&&s.tx[s.tx.length-1]===10&&lines()>=2);             // 起動時の例文が終わるまで
const from=a.pwm.length,n=lines();a.rx.push(...Buffer.from(text+'\n'));a.run(()=>lines()>n);
const w=a.pwm.slice(from);console.log(Buffer.from(a.tx).toString('utf8').trim().split('\n').pop());if(!w.length)process.exit(1);
// D9のPWMの平均電圧に、回路例と同じ1次+1次のローパスフィルター (約4.8kHz) をかけて48kHzで記録する
const R=48000,OS=4,k=1-Math.exp(-2*Math.PI*4800/(R*OS)),o=[];let i=0,cur=125,x=0,y=0;const t0=w[0][0],end=w[w.length-1][0];
for(let j=0,t=t0;t<end;j++,t=t0+j*16e6/(R*OS)){while(i<w.length&&w[i][0]<=t)cur=w[i++][1];x+=k*((cur-125)/125-x);y+=k*(x-y);if(j%OS===0)o.push(y)}
const b=Buffer.alloc(44+2*o.length);b.write('RIFF',0);b.writeUInt32LE(36+2*o.length,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(R,24);b.writeUInt32LE(R*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(2*o.length,40);
o.forEach((v,j)=>b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32000),44+2*j));fs.writeFileSync(out,b);console.log(out,(o.length/R).toFixed(2)+'秒');
