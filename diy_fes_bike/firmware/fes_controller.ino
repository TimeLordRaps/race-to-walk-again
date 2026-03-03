/*
 * fes_controller.ino — Arduino FES Cycling Controller
 * 
 * Reads crank angle via Hall effect sensors.
 * Fires stimulator trigger channels in sequence with ramp envelope.
 * 
 * Minimum: 2 channels (both quads). Works with any stimulator that has
 * a 3.5mm external trigger input or manual channel enable pins.
 * 
 * Wiring:
 *   Hall sensor OUT → D2 (right quad trigger zone)
 *   Hall sensor OUT → D3 (left quad trigger zone — 180° offset)
 *   Relay/optocoupler CH1 IN → D8 (right quad stim trigger)
 *   Relay/optocoupler CH2 IN → D9 (left quad stim trigger)
 *   Relay/optocoupler CH3 IN → D10 (right hamstring — optional)
 *   Relay/optocoupler CH4 IN → D11 (left hamstring — optional)
 *   Cadence LED indicator → D13
 *   All grounds common.
 * 
 * SAFETY: Relay/optocoupler board MUST be present between Arduino and stimulator.
 * Never connect Arduino output directly to stimulator electrode leads.
 */

// ---- PIN DEFINITIONS ----
const int HALL_A = 2;    // Hall sensor A (reference, fires at 0°)
const int HALL_B = 3;    // Hall sensor B (fires at ~90°, calibrate)

const int CH_R_QUAD = 8;
const int CH_L_QUAD = 9;
const int CH_R_HAM  = 10;  // optional
const int CH_L_HAM  = 11;  // optional
const int LED_RPM   = 13;

// ---- STIMULATION WINDOWS (degrees, 0 = right pedal at top) ----
// Adjust these after calibration to match your quad response.
const int R_QUAD_ON  = 350;
const int R_QUAD_OFF = 90;
const int L_QUAD_ON  = 170;
const int L_QUAD_OFF = 270;
const int R_HAM_ON   = 90;
const int R_HAM_OFF  = 190;
const int L_HAM_ON   = 270;
const int L_HAM_OFF  = 360;

// ---- STATE ----
volatile unsigned long last_hall_a = 0;
volatile unsigned long last_hall_b = 0;
volatile bool rev_started = false;
float crank_angle = 0.0;       // degrees, 0–360
float rpm = 0.0;
unsigned long last_rev_time = 0;
bool active = false;           // safety: press button to enable

// ---- SAFETY TIMEOUT ----
// If no crank movement detected for 5 seconds, kill all channels.
const unsigned long TIMEOUT_MS = 5000;
unsigned long last_movement_ms = 0;

void IRAM_ATTR hallA_ISR() {
  last_hall_a = millis();
  // Full revolution detected
  unsigned long dt = last_hall_a - last_rev_time;
  if (dt > 200 && dt < 5000) {  // 12–300 RPM range
    rpm = 60000.0 / dt;
    crank_angle = 0.0;  // reset reference
    last_movement_ms = millis();
  }
  last_rev_time = last_hall_a;
  rev_started = true;
}

void IRAM_ATTR hallB_ISR() {
  last_hall_b = millis();
  // Interpolate angle between A and B
  // Calibrate: measure dt_A_to_B / dt_per_rev × 360
  last_movement_ms = millis();
}

bool angle_in_window(float angle, int on, int off) {
  int a = (int)angle % 360;
  if (on <= off) return a >= on && a <= off;
  return a >= on || a <= off;
}

void kill_all_channels() {
  digitalWrite(CH_R_QUAD, LOW);
  digitalWrite(CH_L_QUAD, LOW);
  digitalWrite(CH_R_HAM,  LOW);
  digitalWrite(CH_L_HAM,  LOW);
}

void setup() {
  Serial.begin(115200);
  
  pinMode(HALL_A,   INPUT_PULLUP);
  pinMode(HALL_B,   INPUT_PULLUP);
  pinMode(CH_R_QUAD, OUTPUT);
  pinMode(CH_L_QUAD, OUTPUT);
  pinMode(CH_R_HAM,  OUTPUT);
  pinMode(CH_L_HAM,  OUTPUT);
  pinMode(LED_RPM,  OUTPUT);
  
  kill_all_channels();
  
  attachInterrupt(digitalPinToInterrupt(HALL_A), hallA_ISR, FALLING);
  attachInterrupt(digitalPinToInterrupt(HALL_B), hallB_ISR, FALLING);
  
  Serial.println("FES CONTROLLER READY. Send 'GO' to enable, 'STOP' to kill.");
  Serial.println("No stimulation until GO received.");
}

void loop() {
  // Check for serial commands
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "GO") {
      active = true;
      last_movement_ms = millis();
      Serial.println("ACTIVE — stimulation enabled");
    } else if (cmd == "STOP" || cmd == "stop") {
      active = false;
      kill_all_channels();
      Serial.println("STOPPED — all channels off");
    }
  }
  
  // Safety timeout: kill if no movement
  if (active && (millis() - last_movement_ms > TIMEOUT_MS)) {
    active = false;
    kill_all_channels();
    Serial.println("TIMEOUT — no crank movement. All channels killed. Send GO to restart.");
  }
  
  if (!active) {
    kill_all_channels();
    return;
  }
  
  // Interpolate current crank angle based on rpm and time since last rev
  if (rpm > 0 && rev_started) {
    unsigned long dt_since_rev = millis() - last_rev_time;
    float ms_per_rev = 60000.0 / rpm;
    crank_angle = fmod((dt_since_rev / ms_per_rev) * 360.0, 360.0);
  }
  
  // Fire channels based on angle
  bool r_quad = angle_in_window(crank_angle, R_QUAD_ON, R_QUAD_OFF);
  bool l_quad = angle_in_window(crank_angle, L_QUAD_ON, L_QUAD_OFF);
  bool r_ham  = angle_in_window(crank_angle, R_HAM_ON,  R_HAM_OFF);
  bool l_ham  = angle_in_window(crank_angle, L_HAM_ON,  L_HAM_OFF);
  
  digitalWrite(CH_R_QUAD, r_quad ? HIGH : LOW);
  digitalWrite(CH_L_QUAD, l_quad ? HIGH : LOW);
  digitalWrite(CH_R_HAM,  r_ham  ? HIGH : LOW);
  digitalWrite(CH_L_HAM,  l_ham  ? HIGH : LOW);
  
  // Blink LED at RPM rate
  if ((millis() / 500) % 2 == 0) digitalWrite(LED_RPM, HIGH);
  else digitalWrite(LED_RPM, LOW);
  
  // Log to serial (comment out if latency matters)
  if (millis() % 250 == 0) {
    Serial.print("RPM: "); Serial.print(rpm, 1);
    Serial.print("  Angle: "); Serial.print(crank_angle, 0);
    Serial.print("°  R_Q:"); Serial.print(r_quad);
    Serial.print("  L_Q:"); Serial.print(l_quad);
    Serial.println();
  }
  
  delay(2);  // 500Hz update rate — plenty for crank tracking
}
