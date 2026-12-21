import type { ReminderTone, SoundSettings } from '@/types/domain';

export interface ReminderToneOption {
  id: ReminderTone;
  label: string;
  description: string;
}

export const REMINDER_TONE_OPTIONS: ReminderToneOption[] = [
  {
    id: 'soft-chime',
    label: 'Soft Chime',
    description: 'Warm rising fifth (A4 → E5), calm and gentle.',
  },
  {
    id: 'warm-bell',
    label: 'Warm Bell',
    description: 'Resonant singing-bowl tone with subtle harmonic decay.',
  },
  {
    id: 'olive-pulse',
    label: 'Olive Pulse',
    description: 'Two soft rounded notes, quiet and grounded.',
  },
  {
    id: 'quiet-click',
    label: 'Quiet Click',
    description: 'Minimal tactile double-tap for subtle alerts.',
  },
];

let sharedAudioContext: AudioContext | null = null;

function getAudioContextConstructor():
  | (new () => AudioContext)
  | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function isAudioSupported(): boolean {
  return getAudioContextConstructor() !== null;
}

export function isVibrationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

function ensureAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  if (!sharedAudioContext) {
    try {
      sharedAudioContext = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

function scheduleNote(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.04);
}

/** Synthesizes the selected reminder tone using the Web Audio API (100% offline). */
export function playReminderTone(tone: ReminderTone): boolean {
  const ctx = ensureAudioContext();
  if (!ctx) return false;

  try {
    switch (tone) {
      case 'soft-chime':
        scheduleNote(ctx, 440, 0, 0.55, 0.09, 'sine');
        scheduleNote(ctx, 659.25, 0.14, 0.72, 0.075, 'sine');
        break;
      case 'warm-bell':
        scheduleNote(ctx, 523.25, 0, 0.95, 0.085, 'sine');
        scheduleNote(ctx, 783.99, 0.02, 0.65, 0.032, 'triangle');
        break;
      case 'olive-pulse':
        scheduleNote(ctx, 349.23, 0, 0.24, 0.085, 'sine');
        scheduleNote(ctx, 440, 0.2, 0.36, 0.08, 'sine');
        break;
      case 'quiet-click':
        scheduleNote(ctx, 320, 0, 0.08, 0.06, 'triangle');
        scheduleNote(ctx, 420, 0.09, 0.09, 0.045, 'triangle');
        break;
      default:
        scheduleNote(ctx, 440, 0, 0.5, 0.08, 'sine');
    }
    return true;
  } catch {
    return false;
  }
}

export function triggerVibration(pattern: number | number[]): boolean {
  if (!isVibrationSupported()) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export type AppFeedbackKind = 'check' | 'uncheck' | 'water' | 'milestone';

/** Subtle UI feedback sound + light haptic tap gated strictly by SoundSettings. */
export function playAppFeedback(
  kind: AppFeedbackKind,
  sound: SoundSettings
): void {
  if (sound.appSoundsEnabled) {
    const ctx = ensureAudioContext();
    if (ctx) {
      try {
        if (kind === 'check') {
          scheduleNote(ctx, 392, 0, 0.14, 0.04, 'sine');
          scheduleNote(ctx, 523.25, 0.06, 0.18, 0.032, 'sine');
        } else if (kind === 'uncheck') {
          scheduleNote(ctx, 330, 0, 0.1, 0.024, 'sine');
        } else if (kind === 'water') {
          scheduleNote(ctx, 494, 0, 0.12, 0.03, 'sine');
          scheduleNote(ctx, 622, 0.05, 0.14, 0.022, 'sine');
        } else {
          scheduleNote(ctx, 440, 0, 0.22, 0.045, 'sine');
          scheduleNote(ctx, 554.37, 0.09, 0.26, 0.04, 'sine');
          scheduleNote(ctx, 659.25, 0.18, 0.34, 0.035, 'sine');
        }
      } catch {
        // Ignore audio playback rejections when blocked by browser autoplay policy
      }
    }
  }

  if (sound.vibrationEnabled && kind !== 'uncheck') {
    triggerVibration(kind === 'milestone' ? [25, 30, 25] : 16);
  }
}

/** Plays notification alert sound and/or vibration independently according to user toggles. */
export function playNotificationAlert(sound: SoundSettings): {
  playedSound: boolean;
  vibrated: boolean;
} {
  const playedSound = sound.notificationSoundsEnabled
    ? playReminderTone(sound.reminderTone)
    : false;
  const vibrated = sound.vibrationEnabled
    ? triggerVibration([120, 60, 120])
    : false;
  return { playedSound, vibrated };
}

/** Lets users preview a specific tone inside Sound Settings. */
export function previewReminderTone(
  tone: ReminderTone,
  vibrateAlso: boolean
): { playedSound: boolean; vibrated: boolean } {
  const playedSound = playReminderTone(tone);
  const vibrated = vibrateAlso ? triggerVibration([90, 40, 90]) : false;
  return { playedSound, vibrated };
}
