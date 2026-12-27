// SPDX-License-Identifier: Apache-2.0
// 起動すると一度だけ喋る。D9 に README の回路 (イヤホンまたはアンプ) をつなぐ
#include <KoyoriPico.h>

void setup() {
  KoyoriPico.begin();
  KoyoriPico.say(F("こんにちわ、こより ぴ^こです。"));   // ^ の直前がアクセントの山
}

void loop() {}
