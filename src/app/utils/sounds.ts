/**
 * Premium Sound System
 *
 * Features:
 *   • Master volume + independent UI / SFX channels
 *   • Mute toggle (persisted)
 *   • 20+ sound types — all synthesised via Web Audio API (no file deps)
 *   • Respects soundsEnabled flag; gracefully no-ops when AudioContext unavailable
 */

const MASTER_VOL_KEY = "snd_masterVol";
const UI_VOL_KEY = "snd_uiVol";
const SFX_VOL_KEY = "snd_sfxVol";
const ENABLED_KEY = "soundsEnabled";

function loadNum(key: string, def: number): number {
  try {
    const v = parseFloat(localStorage.getItem(key) ?? "");
    return isNaN(v) ? def : Math.max(0, Math.min(1, v));
  } catch { return def; }
}

class SoundManager {
  private enabled: boolean;
  private masterVol: number;
  private uiVol: number;
  private sfxVol: number;
  private ctx: AudioContext | null = null;
  // Throttle rapid-fire UI sounds to prevent stacking
  private lastUISound = 0;
  private readonly UI_THROTTLE_MS = 30;

  constructor() {
    this.enabled  = localStorage.getItem(ENABLED_KEY) !== "false";
    this.masterVol = loadNum(MASTER_VOL_KEY, 0.6);
    this.uiVol    = loadNum(UI_VOL_KEY,     0.7);
    this.sfxVol   = loadNum(SFX_VOL_KEY,    0.8);
  }

  // ─── AudioContext ──────────────────────────────────────────────────────────

  private getCtx(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx || this.ctx.state === "closed") {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    } catch { return null; }
  }

  // ─── Core synthesiser ─────────────────────────────────────────────────────

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = "sine",
    channel: "ui" | "sfx" = "ui",
    startAt = 0,
    attack = 0.005,
    gain = 0.3
  ): void {
    // Throttle rapid-fire UI sounds (staggered notes with startAt > 0 always play)
    if (channel === "ui" && startAt === 0) {
      const now = Date.now();
      if (now - this.lastUISound < this.UI_THROTTLE_MS) return;
      this.lastUISound = now;
    }
    const ctx = this.getCtx();
    if (!ctx) return;
    const chVol = channel === "ui" ? this.uiVol : this.sfxVol;
    const vol = gain * chVol * this.masterVol;
    if (vol <= 0) return;

    const osc  = ctx.createOscillator();
    const gn   = ctx.createGain();
    osc.connect(gn);
    gn.connect(ctx.destination);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);

    const t0 = ctx.currentTime + startAt;
    gn.gain.setValueAtTime(0, t0);
    gn.gain.linearRampToValueAtTime(vol, t0 + attack);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(attack + 0.001, dur));

    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // ─── Volume API ────────────────────────────────────────────────────────────

  setEnabled(v: boolean)      { this.enabled = v;                                localStorage.setItem(ENABLED_KEY,    String(v));              }
  isEnabled()                  { return this.enabled; }
  setMasterVolume(v: number)  { this.masterVol = Math.max(0, Math.min(1, v));    localStorage.setItem(MASTER_VOL_KEY, String(this.masterVol)); }
  getMasterVolume()            { return this.masterVol; }
  setUIVolume(v: number)      { this.uiVol    = Math.max(0, Math.min(1, v));    localStorage.setItem(UI_VOL_KEY,     String(this.uiVol));     }
  getUIVolume()                { return this.uiVol; }
  setSFXVolume(v: number)     { this.sfxVol   = Math.max(0, Math.min(1, v));    localStorage.setItem(SFX_VOL_KEY,    String(this.sfxVol));    }
  getSFXVolume()               { return this.sfxVol; }
  mute()                       { this.setEnabled(false); }
  unmute()                     { this.setEnabled(true);  }
  toggleMute()                 { this.setEnabled(!this.enabled); }

  // ─── UI sounds ─────────────────────────────────────────────────────────────

  playClick()          { this.tone(900,  0.055, "sine",     "ui",  0,     0.002, 0.22); }
  playHover()          { this.tone(1100, 0.04,  "sine",     "ui",  0,     0.002, 0.08); }
  playCardHover()      { this.tone(1200, 0.025, "sine",     "ui",  0,     0.001, 0.06); }
  playToggle()         { this.tone(660,  0.06,  "sine",     "ui",  0,     0.002, 0.18);
                         this.tone(820,  0.05,  "sine",     "ui",  0.065, 0.002, 0.14); }
  playSwipe()          { this.tone(600,  0.09,  "triangle", "ui",  0,     0.003, 0.15); }
  playRefresh()        { this.tone(500,  0.06,  "sine",     "ui",  0,     0.005, 0.18);
                         this.tone(620,  0.06,  "sine",     "ui",  0.07,  0.005, 0.18); }
  playPageTransition() { this.tone(440,  0.08,  "sine",     "ui",  0,     0.01,  0.14);
                         this.tone(520,  0.07,  "sine",     "ui",  0.07,  0.01,  0.12); }
  playPinEntry()       { this.tone(900 + Math.random() * 300, 0.045, "sine", "ui", 0, 0.001, 0.2); }

  // ─── SFX sounds ────────────────────────────────────────────────────────────

  playSuccess()     { this.tone(600,  0.12, "sine",      "sfx", 0,    0.01,  0.35);
                      this.tone(900,  0.14, "sine",      "sfx", 0.11, 0.01,  0.35); }
  playError()       { this.tone(220,  0.18, "sawtooth",  "sfx", 0,    0.005, 0.28);
                      this.tone(180,  0.12, "sawtooth",  "sfx", 0.14, 0.005, 0.22); }
  playWarning()     { this.tone(400,  0.14, "triangle",  "sfx", 0,    0.005, 0.30);
                      this.tone(400,  0.12, "triangle",  "sfx", 0.18, 0.005, 0.25); }
  playNotification(){ this.tone(1000, 0.08, "sine",      "sfx", 0,    0.005, 0.28);
                      this.tone(1200, 0.08, "sine",      "sfx", 0.09, 0.005, 0.28);
                      this.tone(1000, 0.08, "sine",      "sfx", 0.18, 0.005, 0.22); }
  playLoginSuccess(){ this.tone(523,  0.1,  "sine",      "sfx", 0,    0.01,  0.30);
                      this.tone(659,  0.1,  "sine",      "sfx", 0.08, 0.01,  0.30);
                      this.tone(784,  0.16, "sine",      "sfx", 0.16, 0.01,  0.35); }
  playLogout()      { this.tone(600,  0.1,  "sine",      "sfx", 0,    0.005, 0.25);
                      this.tone(440,  0.14, "sine",      "sfx", 0.08, 0.005, 0.20); }
  playQRScan()      { this.tone(800,  0.05, "square",    "sfx", 0,    0.002, 0.18);
                      this.tone(1200, 0.08, "sine",      "sfx", 0.06, 0.005, 0.28);
                      this.tone(1600, 0.1,  "sine",      "sfx", 0.13, 0.005, 0.30); }
  playAIResponse()  { this.tone(880,  0.07, "sine",      "sfx", 0,    0.003, 0.18);
                      this.tone(1100, 0.06, "sine",      "sfx", 0.08, 0.003, 0.14); }
  playMessageSent() { this.tone(700,  0.06, "sine",      "sfx", 0,    0.003, 0.20);
                      this.tone(1000, 0.05, "triangle",  "sfx", 0.07, 0.003, 0.15); }
  playSync()        { this.tone(440,  0.07, "sine",      "sfx", 0,    0.005, 0.22);
                      this.tone(554,  0.07, "sine",      "sfx", 0.08, 0.005, 0.22);
                      this.tone(659,  0.1,  "sine",      "sfx", 0.16, 0.005, 0.25); }
}

export const sounds = new SoundManager();
