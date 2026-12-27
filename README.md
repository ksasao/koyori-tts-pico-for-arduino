# KoyoriPico – Koyori-TTS Pico for Arduino

Arduino Uno R3やLeonardo単体で日本語を読み上げる音声合成ライブラリです。かなとローマ字の文を、外部の音声ICや通信を使わずに実時間で音声にします。

[Koyori-TTS Pico](https://koyori.yosbase.dev/pico/) の音声モデル（996バイト）を使用しています。計算方式は [MSX版](https://github.com/ksasao/koyori-tts-pico-for-msx) をもとにC++へ移植しました。

**実行例**: [Arduino Leonardoでの動作（Xの投稿）](https://x.com/ksasao/status/2137326714992951712)

> [!NOTE]
> 非公式の移植版であり、Koyori-TTSの作者による公認および保証はありません。動作はATmega328PとATmega32U4の命令シミュレータで確認しています。実機では、Arduino Leonardoと[イヤホン回路](#31-イヤホン出力最小構成)で発声を確認しました。Uno R3の実機とスピーカー回路は未確認です。

```cpp
#include <KoyoriPico.h>

void setup() {
  KoyoriPico.begin();
  KoyoriPico.say(F("こんにちわ、こより ぴ^こです。"));
}

void loop() {}
```

同じスケッチを、Uno R3、Nano、Leonardo、Microで変更せずに使用できます。

## 1. インストール

1. [ZIPファイル](https://github.com/ksasao/koyori-tts-pico-for-arduino/archive/refs/heads/main.zip)をダウンロードします。
2. Arduino IDEのメニューから「スケッチ」→「ライブラリをインクルード」→「.ZIP形式のライブラリをインストール」を選び、ダウンロードしたファイルを指定します。
3. D9に[回路](#3-回路)を接続します。
4. 「ファイル」→「スケッチ例」→「KoyoriPico」から例を開き、書き込みます。

| スケッチ例 | 内容 |
|---|---|
| [HelloWorld](examples/HelloWorld/HelloWorld.ino) | 起動時に1文を読み上げます |
| [SerialSpeech](examples/SerialSpeech/SerialSpeech.ino) | シリアルモニタ（115200bps、改行あり）に入力した文を読み上げます |

## 2. 使用方法

### 2.1 関数

| 関数 | 内容 |
|---|---|
| `KoyoriPico.begin()` | 音声出力を準備します。最初に1回呼び出します |
| `KoyoriPico.say(文)` | 文を読み上げ、終わるまで戻りません。成功すると `true` を返します |
| `KoyoriPico.end()` | 出力を止め、タイマーをArduinoの初期設定に戻します。再開するには `begin()` を呼び出します |
| `KoyoriPico.underruns()` | 直前の `say()` で計算が間に合わなかったフレーム数です。通常は0です |

`say()` の引数には、`F("...")`、文字列（`const char *`）、`String` を指定できます。固定の文は、RAMを消費しない `F("...")` を推奨します。

次の場合、`say()` は音を出さずに `false` を返します。

- `begin()` を呼び出していない
- 解釈できない文字を含む
- 音素数が上限（休止を含めて128）を超える

### 2.2 文の表記

| 表記 | 解釈 |
|---|---|
| ひらがな、カタカナ、ローマ字 | 発音どおりに記述します（助詞「は」は「わ」、「へ」は「え」） |
| `^` `↓` | 直前のモーラをアクセント核とします。1アクセント句に1個 |
| 空白 `/` `\|` `・` | アクセント句の境界（休止なし） |
| `、` `。` `！` `,` `.` `!` | 休止 |
| `？` `?` | 休止。直前の句を疑問文とします |

漢字と数字には対応していません。`^` と空白を適切に入れると、抑揚が自然に近づきます。

### 2.3 数値を読み上げる例

数字はかなに置き換えて渡します。

```cpp
int t = 23;
const char *const digits[] = {"ぜろ", "いち", "にー", "さん", "よん", "ごー", "ろく", "なな", "はち", "きゅー"};
KoyoriPico.say(String("おんどわ、") + digits[t / 10] + "じゅー " + digits[t % 10] + "どです。");
```

## 3. 回路

### 3.1 イヤホン出力（最小構成）

![イヤホン出力の回路図](extras/img/circuit-earphone.svg)

| 記号 | 値 | 役割 |
|---|---|---|
| R1 | 470Ω | 音量と電流の制限 |
| C1 | 10µF、耐圧10V以上（＋をR1側） | 直流成分の遮断 |
| – | 3.5mmステレオジャック | LとRを接続し、両耳で同じ音を再生します |

PWMの64kHz成分は可聴域より高いため、ローパスフィルターを省略しています。32Ω、感度100dB/mWのイヤホンでの音圧の計算値は次のとおりです。

| R1 | 平均 | 最大 | ピン電流の最大 |
|---|---:|---:|---:|
| 1kΩ | 約68dB | 約85dB | 2.4mA |
| 470Ω | 約74dB | 約91dB | 4.9mA |
| 220Ω | 約80dB | 約97dB | 9.6mA |

- 初めて鳴らすときはイヤホンを耳から離し、音量を確認してから装着してください。感度の高いイヤホンでは、R1を1kΩ以上にします。音が小さい場合は、R1を220Ωにすると約6dB大きくなります。
- R1を省略しないでください。過大な音量と、ピンの過電流の原因になります。
- この回路をアンプやPCの音声入力に接続しないでください。負荷が軽いと、約5Vp-pのPWM信号がそのまま加わります。

### 3.2 スピーカー出力

![スピーカー出力の回路図](extras/img/circuit.svg)

| 記号 | 値 | 役割 |
|---|---|---|
| R1 / C1、R2 / C2 | 1kΩ / 33nF、10kΩ / 3.3nF | ローパスフィルター（各約4.8kHz） |
| C3 | 0.1µF | 直流成分の除去 |
| R3 / VR1 | 100kΩ / 10kΩ（Aカーブ） | 入力の減衰と音量調整 |
| C4 / C5 | 100µF / 0.1µF | 電源の安定化。LM386の近くに配置します |
| R4 / C6 | 10Ω / 47nF | 発振防止 |
| C7 | 220µF | スピーカーへの直流の遮断 |
| SP | 8Ω、0.5W以上 | スピーカー |

- LM386の1、7、8番ピンは接続しません。
- スピーカーをD9に直接接続しないでください。ピンの電流定格を超えます。
- 音量は最小から少しずつ上げてください。
- PAM8403などのアンプ基板を使う場合は、VR1の中央端子を基板の入力に接続します。スピーカーの−側はGNDに接続せず、基板の出力端子に接続します。

## 4. 仕様

| 項目 | 内容 |
|---|---|
| 対象 | ATmega328P、16MHz（Arduino Uno R3、Nanoなど）<br>ATmega32U4、16MHz（Arduino Leonardo、Microなど） |
| 音声出力 | D9、PWM 64kHz、標本化周波数8kHz（中点補間により16kHzで更新） |
| フラッシュ | Uno 12,656バイト、Leonardo 15,676バイト（HelloWorld全体） |
| RAM | 静的領域 Uno 1,151バイト、Leonardo 1,289バイト（HelloWorld全体）、スタック最大約190バイト |
| CPU使用率 | 再生中38〜58%（Unoでの測定。文によって異なる） |
| 使用するタイマー | タイマー1（PWM）と、16kHzの割り込み用にUnoではタイマー2、Leonardoではタイマー3 |

- Uno R4、Mega、ESP32などには対応していません。
- Servoライブラリと `tone()` は併用できません。`begin()` から `end()` までの間、UnoではD3、D10、D11、LeonardoではD5、D10の `analogWrite()` を使用できません。
- Leonardoでは、シリアルモニタを開く前に送った文字は表示されません。起動直後の表示が必要な場合は、`Serial.begin()` の後に `while (!Serial);` を置きます。
- 再生中に割り込みを約50µs以上禁止すると、音が乱れます。
- 音素数の上限は、[KoyoriPico.h](src/KoyoriPico.h) の `KOYORI_MAX_PHONES` で変更できます（最大254）。1音素につきRAMを2バイト使用します。

## 5. 処理方式

1. 文を音素とアクセントの列に変換します。
2. 16msのフレームごとに、4bit量子化ニューラルネットワークで音高、有声度、スペクトル包絡を推論します。
3. 対数領域の余弦変換により、1周期分のパルス応答を求めます。
4. パルス応答を基本周期ごとに重畳加算し、8kHzの波形を生成します。

波形は256標本のリングバッファに書き込みます。128標本ずつの2面のうち、一方の再生中に他方を計算します。パルス応答の裾は次の面の先頭57標本に重なるため、その部分の再生が終わるまで重畳加算を待ちます。

PWMの周期は250クロックで、出力の更新間隔1,000クロックのちょうど4分の1です。両者の位相をそろえ、割り込みの遅れが変動しても出力の切り替わる時刻が変わらないようにしています。割り込みでは、計算済みの値を書き込んでから次の値を計算し、USBなど他の割り込みによる遅れの許容量を確保しています。

推論と余弦変換の詳細は、MSX版の[アルゴリズム解説](https://github.com/ksasao/koyori-tts-pico-for-msx/blob/main/docs/algorithm.md)を参照してください。MSX版との主な違いは次のとおりです。

| 項目 | MSX版 | 本ライブラリ |
|---|---|---|
| 推論 | 1フレームおき（間は補間） | 毎フレーム |
| 積和 | 積の表の参照 | 乗算命令（1回25クロック） |
| 音声の保存 | 4bit ADPCMで空きRAMに蓄積 | なし（リングバッファのみ） |
| 出力 | PSG 3チャンネルの音量 | 250段階のPWM |

## 6. 検証

UnoとLeonardo用にコンパイルした実行ファイルを、付属の命令シミュレータで動かして確認しました。Leonardoでは、PCとのUSB通信と1msごとのUSB割り込みも模擬しています。

- **計算結果**: 15文で、MSX版のZ80プログラムを毎フレーム推論に変更した場合の出力と、全標本が一致しました。
- **処理時間**: 上記のすべてで、再生に間に合わなかったフレームはありませんでした。
- **出力時刻**: 上記のすべてで、出力の切り替わる間隔は常に1,000クロックでした。Leonardoで再生中にポートを開くなどのUSBの制御要求が届くと、間隔がまれに16µsずれます。標本の値には影響しません。
- **原実装との差**: スペクトル包絡の距離は、4例文で1.17〜1.31dBでした（[測定条件](https://github.com/ksasao/koyori-tts-pico-for-msx/blob/main/docs/algorithm.md#72-スペクトル包絡の距離)）。アナログ回路の影響は含みません。

検証は、Node.jsとarduino-cliで再現できます。

```
arduino-cli compile -b arduino:avr:uno --library . --output-dir build examples/SerialSpeech
node extras/tools/test.mjs build/SerialSpeech.ino.hex
node extras/tools/simulate.mjs build/SerialSpeech.ino.hex "こんにちわ" out.wav
```

2行目は出力を期待値と照合し、3行目は任意の文の出力をWAVファイルに保存します。Leonardoの場合は、1行目の `uno` を `leonardo` に変更します。[koyori_tables.h](src/koyori_tables.h) は `node extras/tools/gentables.mjs` で生成できます。

## 7. ライセンス

適用される条件は対象ごとに異なります。詳細は [LICENSE.md](LICENSE.md) に示します。

| 対象 | 条件 |
|---|---|
| コード | [Apache License 2.0](licenses/LICENSE)（[NOTICE](NOTICE)） |
| 音声モデル、`koyori_tables.h`、これらを含む実行ファイル | [Koyori Model License 2.0](licenses/LICENSE-model.md) および [Koyori Voice Terms 1.0](licenses/speakers/koyori/NOTICE.md) |
| 生成音声（話者 Koyori） | [Koyori Voice Terms 1.0](licenses/speakers/koyori/NOTICE.md) |
| 文書、図 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) |

- 本ライブラリを組み込んだ製品や実行ファイルを配布する場合は、`LICENSE.md`、`NOTICE`、`licenses/` を添付する必要があります。
- 生成音声の素材集または学習用データとしての配布、声質の第三者への再提供、なりすましは禁止されています。

Voice by Koyori-TTS (Koyori)
