// SPDX-License-Identifier: Apache-2.0
// examples/SerialSpeech の実行ファイルをシミュレータで動かし、出力を expected.json と照合する
//   node extras/tools/test.mjs build/SerialSpeech.ino.hex
// expected.json は、MSX版のZ80プログラム (毎フレーム推論に変更) の出力から作ったもの
import fs from 'node:fs';import {createHash} from 'node:crypto';import {AVR,loadHex} from './avrsim.mjs';
const hex=loadHex(process.argv[2]),T=JSON.parse(fs.readFileSync(new URL('expected.json',import.meta.url)));
const a=new AVR(hex),lines=()=>a.tx.filter(c=>c===10).length;a.run(()=>lines()>=2);let bad=0,late=0;if(process.argv[3])a.ctl=+process.argv[3];console.log(a.u4?"ATmega32U4":"ATmega328P");
for(const [text,want,count] of T){const from=a.pwm.length,n=lines();a.rx.push(...Buffer.from(text+'\n'));a.run(()=>lines()>n);
 const msg=Buffer.from(a.tx).toString('utf8').trim().split('\n').pop(),w=a.pwm.slice(from,-1),s=w.filter((_,k)=>k&&k%2===0).map(x=>x[1]);
 const clk=x=>Math.floor((x[0]-a.t1zero)/250);let jitter=0;for(const x of w)late=Math.max(late,(x[0]-a.t1zero)%250);for(let k=1;k<w.length;k++)if(clk(w[k])-clk(w[k-1])!==4)jitter++;
 const ok=want?msg.startsWith('OK')&&s.length>=count&&createHash('sha1').update(Buffer.from(s.slice(0,count))).digest('hex')===want&&!jitter:msg.startsWith('NG')&&!w.length;
 if(!ok)bad++;console.log(ok?'合格':'不合格',JSON.stringify(text.length>40?text.slice(0,40)+'…':text),want?`${(count/8000).toFixed(2)}秒`:'(エラーになる入力)')}
console.log(`スタック最大 ${a.ram-1-a.minSP} バイト、出力値の書き込みは周期の先頭から最大 ${late} / 250 クロック`,bad?`不合格 ${bad} 件`:'すべて合格');process.exit(bad?1:0);
