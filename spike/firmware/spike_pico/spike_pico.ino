/*
  SPIKE! arcade controller for Raspberry Pi Pico (RP2040)
  ---------------------------------------------------------
  Build with the "Raspberry Pi Pico/RP2040" Arduino core by Earle Philhower
  (Boards Manager URL: https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json).
  Tools > USB Stack: "Pico SDK" (default). Including Keyboard.h makes the Pico a composite USB device:
    - HID keyboard  -> the buttons type Z X C V B (works in any browser, any OS, no driver)
    - CDC serial    -> the game (Chrome/Edge, Web Serial) sends lamp commands, 115200 baud

  Lamp commands (one per line, from the game):
    A      attract: slow chase over all lamps
    O      game mode: lamps follow presses + mask only
    F      spike flash: all lamps on ~120 ms
    B      blink all lamps 3 times
    W      inward wave S1 -> S4 (Level 3 sweep hint)
    M<h>   steady mask, one hex digit 0..1F: bit0=S1 .. bit3=S4, bit4=START

  The board never writes key characters to serial (the game would count them twice).

  Wiring:
    Buttons: normally-open contact between GPIO and GND (internal pull-up, pressed = LOW).
    Lamps:   GPIO -> ULN2803 input; ULN2803 output -> lamp "-"; lamp "+" -> lamp supply (5 V or 12 V);
             ULN2803 pin 9 (GND) to Pico GND and supply GND; pin 10 (COM) to lamp supply "+".
             (3.3 V logic drives the ULN2803 fine. Never drive 5/12 V lamps straight from a Pico pin.)
*/
#include <Keyboard.h>

const uint8_t N = 5;                                   // S1 S2 S3 S4 START
const uint8_t BTN[N]  = {2, 3, 4, 5, 6};               // GP2..GP6
const uint8_t LAMP[N] = {10, 11, 12, 13, 14};          // GP10..GP14 -> ULN2803
const char    KEY[N]  = {'z', 'x', 'c', 'v', 'b'};
const uint16_t DEBOUNCE_MS = 5;

bool     pressed[N]  = {false};
uint32_t lastEdge[N] = {0};

enum Mode { MODE_GAME, MODE_ATTRACT };
Mode     mode = MODE_ATTRACT;
uint8_t  mask = 0;                                     // steady lamps requested by the game
uint32_t flashUntil = 0;                               // spike flash
uint32_t blinkStart = 0;  bool blinking = false;       // 3 blinks
uint32_t waveStart  = 0;  bool waving   = false;       // inward wave
char     line[16];  uint8_t lineLen = 0;

void handleCommand(const char *c) {
  switch (c[0]) {
    case 'A': mode = MODE_ATTRACT; mask = 0; break;
    case 'O': mode = MODE_GAME; break;
    case 'F': flashUntil = millis() + 120; break;
    case 'B': blinking = true; blinkStart = millis(); break;
    case 'W': waving = true; waveStart = millis(); break;
    case 'M': mask = (uint8_t)strtol(c + 1, nullptr, 16) & 0x1F; break;
    default: break;                                    // unknown: ignore
  }
}

void readSerial() {
  while (Serial.available()) {
    char ch = (char)Serial.read();
    if (ch == '\n' || ch == '\r') {
      if (lineLen) { line[lineLen] = 0; handleCommand(line); lineLen = 0; }
    } else if (lineLen < sizeof(line) - 1) {
      line[lineLen++] = ch;
    }
  }
}

void readButtons(uint32_t now) {
  for (uint8_t i = 0; i < N; i++) {
    bool down = (digitalRead(BTN[i]) == LOW);
    if (down != pressed[i] && (now - lastEdge[i]) >= DEBOUNCE_MS) {
      pressed[i] = down; lastEdge[i] = now;
      if (down) Keyboard.press(KEY[i]); else Keyboard.release(KEY[i]);
    }
  }
}

void updateLamps(uint32_t now) {
  uint8_t out = 0;
  if (mode == MODE_ATTRACT) {
    out = 1 << ((now / 180) % N);                      // chase
  } else {
    out = mask;
  }
  if (waving) {                                        // S1 -> S4, 110 ms per lamp, then done
    uint32_t k = (now - waveStart) / 110;
    if (k < 4) out |= 1 << k; else waving = false;
  }
  if (blinking) {                                      // 3 x (150 on, 150 off)
    uint32_t k = (now - blinkStart) / 150;
    if (k < 6) { if ((k & 1) == 0) out |= 0x1F; } else blinking = false;
  }
  if ((int32_t)(flashUntil - now) > 0) out |= 0x1F;
  for (uint8_t i = 0; i < N; i++) {
    if (pressed[i]) out |= 1 << i;                     // a pressed button always lights
    digitalWrite(LAMP[i], (out >> i) & 1);
  }
}

void setup() {
  for (uint8_t i = 0; i < N; i++) {
    pinMode(BTN[i], INPUT_PULLUP);
    pinMode(LAMP[i], OUTPUT);
    digitalWrite(LAMP[i], LOW);
  }
  Serial.begin(115200);                                // USB CDC; baud is ignored over USB
  Keyboard.begin();
}

void loop() {
  uint32_t now = millis();
  readButtons(now);
  readSerial();
  updateLamps(now);
}
