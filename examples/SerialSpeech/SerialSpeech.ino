// SPDX-License-Identifier: Apache-2.0
// シリアルモニタに入力した文を読み上げる
// 起動すると例文を喋る。その後は、115200bps、改行ありで送った文を喋る。
// 例: こんにちわ、せ^かい。   konnichiwa, se^kai.
#include <KoyoriPico.h>

static char line[160];                  // かな1文字は3バイト
static uint8_t len;

static void result(bool ok) {
  if (!ok) Serial.println(F("NG: 読めない文字があるか、文が長すぎます"));
  else if (KoyoriPico.underruns()) Serial.println(F("NG: 計算が間に合いませんでした"));
  else Serial.println(F("OK"));
}

void setup() {
  Serial.begin(115200);
  KoyoriPico.begin();
  Serial.println(F("Koyori-TTS Pico for Arduino"));
  result(KoyoriPico.say(F("こんにちわ、こよりぴ^こです。")));
}

void loop() {
  int c = Serial.read();
  if (c < 0) return;
  if (c != '\n' && c != '\r') {
    if (len < sizeof line) line[len++] = c;
    return;
  }
  if (!len) return;
  bool ok = len < sizeof line;
  if (ok) {
    line[len] = 0;
    ok = KoyoriPico.say(line);
  }
  len = 0;
  result(ok);
}
