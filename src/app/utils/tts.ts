// Enhanced Text-to-Speech Manager for Voice Alerts & Announcements

export type VoiceGender = 'female' | 'male' | 'neutral' | 'system';
export type GreetingStyle = 'friendly' | 'formal' | 'energetic' | 'academic';

export interface AlertCategories {
  classes: boolean;
  attendance: boolean;
  breaks: boolean;
  greetings: boolean;
  streaks: boolean;
  system: boolean;
}

export interface VoiceProfile {
  id: string;
  name: string;
  gender: VoiceGender;
  description: string;
  pitch: number;
  rate: number;
  badge: string;
}

export const PRESET_VOICE_PROFILES: VoiceProfile[] = [
  { id: 'nova', name: 'Nova', gender: 'female', description: 'Warm, clear & encouraging assistant', pitch: 1.1, rate: 1.0, badge: 'Recommended' },
  { id: 'atlas', name: 'Atlas', gender: 'male', description: 'Deep, articulate & professional tone', pitch: 0.9, rate: 0.95, badge: 'Executive' },
  { id: 'echo', name: 'Echo', gender: 'neutral', description: 'Modern, crisp & balanced audio', pitch: 1.0, rate: 1.05, badge: 'Cyber' },
  { id: 'aria', name: 'Aria', gender: 'female', description: 'Soft, gentle & calm voice', pitch: 1.2, rate: 0.9, badge: 'Soothing' },
  { id: 'orion', name: 'Orion', gender: 'male', description: 'Energetic, confident & upbeat', pitch: 0.85, rate: 1.1, badge: 'Dynamic' },
];

class TTSManager {
  private synth: SpeechSynthesis | null = null;
  private enabled: boolean = true;
  private volume: number = 0.8;
  private rate: number = 1.0;
  private pitch: number = 1.0;
  private voiceGender: VoiceGender = 'female';
  private selectedVoiceURI: string = '';
  private greetingStyle: GreetingStyle = 'friendly';
  private autoGreetingEnabled: boolean = true;
  private chimeEnabled: boolean = true;
  private lastSpokenTime: { [key: string]: number } = {};
  private cooldownMs: number = 30000; // 30s cooldown per unique alert key

  private alertCategories: AlertCategories = {
    classes: true,
    attendance: true,
    breaks: true,
    greetings: true,
    streaks: true,
    system: true,
  };

  private voicesList: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.initVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.initVoices();
      }
    }
    this.loadSettings();
  }

  private initVoices() {
    if (!this.synth) return;
    this.voicesList = this.synth.getVoices();
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    if (this.voicesList.length === 0) {
      this.voicesList = this.synth.getVoices();
    }
    return this.voicesList;
  }

  private loadSettings() {
    try {
      const savedEnabled = localStorage.getItem('ttsEnabled');
      this.enabled = savedEnabled !== null ? JSON.parse(savedEnabled) : true;

      const savedVol = localStorage.getItem('ttsVolume');
      this.volume = savedVol !== null ? parseFloat(savedVol) : 0.8;

      const savedRate = localStorage.getItem('ttsRate');
      this.rate = savedRate !== null ? parseFloat(savedRate) : 1.0;

      const savedPitch = localStorage.getItem('ttsPitch');
      this.pitch = savedPitch !== null ? parseFloat(savedPitch) : 1.0;

      const savedGender = localStorage.getItem('ttsVoiceGender');
      this.voiceGender = (savedGender as VoiceGender) || 'female';

      const savedURI = localStorage.getItem('ttsVoiceURI');
      this.selectedVoiceURI = savedURI || '';

      const savedGreetingStyle = localStorage.getItem('ttsGreetingStyle');
      this.greetingStyle = (savedGreetingStyle as GreetingStyle) || 'friendly';

      const savedAutoGreeting = localStorage.getItem('ttsAutoGreeting');
      this.autoGreetingEnabled = savedAutoGreeting !== null ? JSON.parse(savedAutoGreeting) : true;

      const savedChime = localStorage.getItem('ttsChimeEnabled');
      this.chimeEnabled = savedChime !== null ? JSON.parse(savedChime) : true;

      const savedCats = localStorage.getItem('ttsAlertCategories');
      if (savedCats) {
        this.alertCategories = { ...this.alertCategories, ...JSON.parse(savedCats) };
      }
    } catch {
      // Fallback defaults
    }
  }

  // ─── Setters & Getters ──────────────────────────────────────────────────────

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    localStorage.setItem('ttsEnabled', JSON.stringify(enabled));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    localStorage.setItem('ttsVolume', this.volume.toString());
  }

  public getVolumeValue(): number {
    return this.volume;
  }

  public setRate(rate: number) {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
    localStorage.setItem('ttsRate', this.rate.toString());
  }

  public getRateValue(): number {
    return this.rate;
  }

  public setPitch(pitch: number) {
    this.pitch = Math.max(0.5, Math.min(1.5, pitch));
    localStorage.setItem('ttsPitch', this.pitch.toString());
  }

  public getPitchValue(): number {
    return this.pitch;
  }

  public setVoiceGender(gender: VoiceGender) {
    this.voiceGender = gender;
    localStorage.setItem('ttsVoiceGender', gender);
  }

  public getVoiceGender(): VoiceGender {
    return this.voiceGender;
  }

  public setVoiceURI(uri: string) {
    this.selectedVoiceURI = uri;
    localStorage.setItem('ttsVoiceURI', uri);
  }

  public getVoiceURI(): string {
    return this.selectedVoiceURI;
  }

  public setGreetingStyle(style: GreetingStyle) {
    this.greetingStyle = style;
    localStorage.setItem('ttsGreetingStyle', style);
  }

  public getGreetingStyle(): GreetingStyle {
    return this.greetingStyle;
  }

  public setAutoGreeting(enabled: boolean) {
    this.autoGreetingEnabled = enabled;
    localStorage.setItem('ttsAutoGreeting', JSON.stringify(enabled));
  }

  public isAutoGreetingEnabled(): boolean {
    return this.autoGreetingEnabled;
  }

  public setChimeEnabled(enabled: boolean) {
    this.chimeEnabled = enabled;
    localStorage.setItem('ttsChimeEnabled', JSON.stringify(enabled));
  }

  public isChimeEnabled(): boolean {
    return this.chimeEnabled;
  }

  public setCategoryEnabled(cat: keyof AlertCategories, enabled: boolean) {
    this.alertCategories[cat] = enabled;
    localStorage.setItem('ttsAlertCategories', JSON.stringify(this.alertCategories));
  }

  public getAlertCategories(): AlertCategories {
    return { ...this.alertCategories };
  }

  public applyProfile(profileId: string) {
    const prof = PRESET_VOICE_PROFILES.find(p => p.id === profileId);
    if (!prof) return;
    this.setVoiceGender(prof.gender);
    this.setPitch(prof.pitch);
    this.setRate(prof.rate);
  }

  // ─── Voice Resolution ──────────────────────────────────────────────────────

  private getVoice(): SpeechSynthesisVoice | null {
    if (!this.synth) return null;
    const voices = this.getAvailableVoices();
    if (voices.length === 0) return null;

    // 1. Try selected specific voice URI
    if (this.selectedVoiceURI) {
      const matched = voices.find(v => v.voiceURI === this.selectedVoiceURI || v.name === this.selectedVoiceURI);
      if (matched) return matched;
    }

    // 2. Filter by gender heuristics
    const preferred = voices.find(voice => {
      const name = voice.name.toLowerCase();
      const lang = voice.lang.toLowerCase();
      if (!lang.startsWith('en')) return false;

      const isFemale = name.includes('female') || name.includes('samantha') || name.includes('victoria') || name.includes('zira') || name.includes('karen') || name.includes('siri');
      const isMale = name.includes('male') || name.includes('daniel') || name.includes('alex') || name.includes('david') || name.includes('george');

      if (this.voiceGender === 'female' && isFemale) return true;
      if (this.voiceGender === 'male' && isMale) return true;
      return false;
    });

    // 3. Fallback to any English voice
    return preferred || voices.find(v => v.lang.startsWith('en')) || voices[0];
  }

  // ─── Sound Chime Helper ────────────────────────────────────────────────────

  private playChime(): Promise<void> {
    if (!this.chimeEnabled) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) { resolve(); return; }
        const ctx = new AudioContextClass();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5

        gain.gain.setValueAtTime(Math.max(0.01, this.volume * 0.12), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.22);

        setTimeout(() => {
          ctx.close().catch(() => {});
          resolve();
        }, 180);
      } catch {
        resolve();
      }
    });
  }

  // ─── Core Speech Method ─────────────────────────────────────────────────────

  private canSpeak(key: string): boolean {
    const now = Date.now();
    const last = this.lastSpokenTime[key];
    if (!last) return true;
    return (now - last) > this.cooldownMs;
  }

  public async speak(
    text: string,
    options: {
      key?: string;
      category?: keyof AlertCategories;
      pitch?: number;
      rate?: number;
      volume?: number;
      force?: boolean;
    } = {}
  ) {
    if (!this.enabled || !this.synth) return;

    // Category check
    if (options.category && !this.alertCategories[options.category]) {
      return;
    }

    // Cooldown check
    const key = options.key || text;
    if (!options.force && !this.canSpeak(key)) {
      return;
    }

    // Cancel ongoing speech
    this.synth.cancel();

    // Optional audio chime before speech
    if (this.chimeEnabled) {
      await this.playChime();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.volume = options.volume ?? this.volume;
    utterance.rate = options.rate ?? this.rate;
    utterance.pitch = options.pitch ?? this.pitch;

    const voice = this.getVoice();
    if (voice) {
      utterance.voice = voice;
    }

    this.synth.speak(utterance);
    this.lastSpokenTime[key] = Date.now();
  }

  // ─── Enriched Voice Commands & Alerts ──────────────────────────────────────

  public getGreetingText(userName?: string): string {
    const hour = new Date().getHours();
    const name = userName ? userName.split(" ")[0] : "Class Rep";

    if (hour >= 5 && hour < 12) {
      switch (this.greetingStyle) {
        case 'formal':    return `Good morning, ${name}. Here is your academic schedule for today.`;
        case 'energetic': return `Rise and shine, ${name}! Let's make today an awesome day at college!`;
        case 'academic':  return `Greetings ${name}. Today's lectures are ready. Keep attendance high and stay focused.`;
        default:          return `Good morning, ${name}! Ready to manage today's classes?`;
      }
    } else if (hour >= 12 && hour < 17) {
      switch (this.greetingStyle) {
        case 'formal':    return `Good afternoon, ${name}. Session status and attendance logs are updated.`;
        case 'energetic': return `Power through the afternoon, ${name}! You've got this!`;
        case 'academic':  return `Good afternoon ${name}. Remind your class to remain attentive for remaining periods.`;
        default:          return `Good afternoon, ${name}! Hope your classes are running smoothly.`;
      }
    } else {
      switch (this.greetingStyle) {
        case 'formal':    return `Good evening, ${name}. All attendance logs for today are finalized.`;
        case 'energetic': return `Great work today, ${name}! Class Rep duties complete. Time to recharge!`;
        case 'academic':  return `Good evening ${name}. Daily summary generated and saved securely.`;
        default:          return `Good evening, ${name}! Excellent job taking care of your class today.`;
      }
    }
  }

  public speakGreeting(userName?: string) {
    const text = this.getGreetingText(userName);
    this.speak(text, { key: 'daily-greeting', category: 'greetings' });
  }

  public classStarted(subjectName: string, facultyName: string, room?: string) {
    const location = room ? ` in room ${room}` : "";
    const text = `Attention! ${subjectName} class has started with ${facultyName}${location}.`;
    this.speak(text, { key: `class-start-${subjectName}`, category: 'classes' });
  }

  public classEndingSoon(subjectName: string, minutesLeft: number = 5) {
    const text = `${subjectName} class will conclude in ${minutesLeft} minutes. Please wrap up discussion.`;
    this.speak(text, { key: `class-end-${subjectName}`, category: 'classes' });
  }

  public nextClassReminder(subjectName: string, minutesLeft: number) {
    const text = `Upcoming class: ${subjectName} starts in ${minutesLeft} minutes.`;
    this.speak(text, { key: 'next-class-reminder', category: 'classes' });
  }

  public breakStarted() {
    const text = "Break time has started! Enjoy your break and stretch your legs.";
    this.speak(text, { key: 'break-started', category: 'breaks' });
  }

  public lunchStarted() {
    const text = "Lunch break has started. Grab a bite and take a relaxing pause!";
    this.speak(text, { key: 'lunch-started', category: 'breaks' });
  }

  public breakEndingSoon(minutesLeft: number = 2) {
    const text = `Break is ending in ${minutesLeft} minutes. Please proceed to your next lecture hall.`;
    this.speak(text, { key: 'break-ending-soon', category: 'breaks' });
  }

  public attendancePending(periodName?: string) {
    const period = periodName ? `for ${periodName}` : "for the current period";
    const text = `Attendance alert! Please record attendance ${period}.`;
    this.speak(text, { key: 'attendance-pending', category: 'attendance' });
  }

  public attendanceMarked(count?: number) {
    const details = count ? `for ${count} students` : "for all present students";
    const text = `Attendance successfully recorded ${details}.`;
    this.speak(text, { key: 'attendance-marked', category: 'attendance' });
  }

  public lowAttendanceWarning(studentName: string, percentage: number) {
    const text = `Warning! ${studentName} has low attendance at ${percentage} percent. Threshold alert triggered.`;
    this.speak(text, { key: `low-attendance-${studentName}`, category: 'attendance', pitch: 1.1 });
  }

  public streakMilestone(days: number) {
    const text = `Awesome milestone! You have maintained a ${days}-day streak of marking attendance on time!`;
    this.speak(text, { key: `streak-${days}`, category: 'streaks', pitch: 1.15 });
  }

  public holidayAlert(holidayName: string) {
    const text = `Notice: Tomorrow is ${holidayName}. No classes are scheduled. Enjoy your holiday!`;
    this.speak(text, { key: `holiday-${holidayName}`, category: 'system' });
  }

  public backupCompleted() {
    const text = "Data backup completed and safely encrypted.";
    this.speak(text, { key: 'backup-completed', category: 'system' });
  }

  public collegeEnded() {
    const text = "College hours have ended for today. Outstanding work managing your class today!";
    this.speak(text, { key: 'college-ended', category: 'greetings' });
  }

  public stop() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
}

export const tts = new TTSManager();
