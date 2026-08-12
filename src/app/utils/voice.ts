// Voice alert utilities delegating to enhanced TTS Manager
import { tts } from './tts';

class VoiceManager {
  setEnabled(enabled: boolean) {
    tts.setEnabled(enabled);
  }

  isEnabled(): boolean {
    return tts.isEnabled();
  }

  speak(text: string, options: { pitch?: number; rate?: number; volume?: number } = {}) {
    tts.speak(text, { pitch: options.pitch, rate: options.rate, volume: options.volume, force: true });
  }

  classAboutToBegin(subjectName?: string) {
    if (subjectName) {
      tts.nextClassReminder(subjectName, 5);
    } else {
      tts.speak("Class is about to begin in 5 minutes", { category: 'classes' });
    }
  }

  breakTimeStarted() {
    tts.breakStarted();
  }

  attendanceNotMarked() {
    tts.attendancePending();
  }

  lowAttendanceAlert(studentName?: string) {
    if (studentName) {
      tts.lowAttendanceWarning(studentName, 70);
    } else {
      tts.speak("Low attendance alert detected for some students", { category: 'attendance', pitch: 1.1 });
    }
  }

  backupCompleted() {
    tts.backupCompleted();
  }

  attendanceMarked() {
    tts.attendanceMarked();
  }

  semesterEnding() {
    tts.speak("Semester is ending soon. Please review and archive your data.", { category: 'system' });
  }

  reminderToMarkAttendance() {
    tts.attendancePending();
  }
}

export const voice = new VoiceManager();
