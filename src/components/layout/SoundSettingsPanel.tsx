import { useState } from 'react';
import { BellRing, Info, Play, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { Toggle } from '@/components/ui/Toggle';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import {
  REMINDER_TONE_OPTIONS,
  previewReminderTone,
  triggerVibration,
} from '@/services/notifications';
import type { ReminderTone } from '@/types/domain';

export function SoundSettingsPanel() {
  const {
    state,
    audioSupported,
    vibrationSupported,
    updateSoundSettings,
  } = useApp();
  const [lastPreview, setLastPreview] = useState<string | null>(null);

  if (!state) return null;
  const s = state.preferences.sound;

  const handleSelectTone = (tone: ReminderTone) => {
    updateSoundSettings({ reminderTone: tone });
    if (audioSupported) {
      const res = previewReminderTone(tone, false);
      setLastPreview(
        res.playedSound
          ? `Previewed ${REMINDER_TONE_OPTIONS.find((t) => t.id === tone)?.label}`
          : 'Audio blocked by browser until interaction.'
      );
    }
  };

  const handlePreviewSelected = () => {
    const res = previewReminderTone(s.reminderTone, s.vibrationEnabled);
    if (res.playedSound || res.vibrated) {
      setLastPreview(
        `Played ${res.playedSound ? 'tone' : ''}${res.playedSound && res.vibrated ? ' + ' : ''}${res.vibrated ? 'vibration' : ''}`
      );
    } else {
      setLastPreview('Browser blocked audio or vibration is unsupported here.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Support status */}
      <div className="flex flex-wrap gap-2">
        <Badge tone={audioSupported ? 'olive' : 'neutral'}>
          <Volume2 className="w-3 h-3" />
          Web Audio: {audioSupported ? 'Supported' : 'Unavailable'}
        </Badge>
        <Badge tone={vibrationSupported ? 'olive' : 'neutral'}>
          <Smartphone className="w-3 h-3" />
          Vibration API: {vibrationSupported ? 'Supported' : 'Unsupported on this device'}
        </Badge>
      </div>

      {/* App Sounds */}
      <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="mt-0.5 shrink-0 text-accent-beige">
            {s.appSoundsEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-text-muted" />
            )}
          </span>
          <div>
            <p className="text-xs font-medium text-text-primary">App sounds</p>
            <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
              Subtle tactile chimes when completing tasks, habits, routine steps, or logging water.
            </p>
          </div>
        </div>
        <Toggle
          checked={s.appSoundsEnabled}
          onChange={(checked) => updateSoundSettings({ appSoundsEnabled: checked })}
          label="Enable app sounds"
        />
      </div>

      {/* Notification Sounds */}
      <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <BellRing className="w-4 h-4 text-accent-olive-soft shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-text-primary">
              Notification sounds
            </p>
            <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
              Plays your selected reminder tone when a scheduled reminder triggers.
            </p>
          </div>
        </div>
        <Toggle
          checked={s.notificationSoundsEnabled}
          onChange={(checked) =>
            updateSoundSettings({ notificationSoundsEnabled: checked })
          }
          label="Enable notification sounds"
        />
      </div>

      {/* Tone Picker */}
      <div
        className={cn(
          'space-y-2.5 transition-opacity',
          !s.notificationSoundsEnabled && 'opacity-50'
        )}
      >
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
            Reminder tone
          </p>
          <button
            type="button"
            disabled={!audioSupported}
            onClick={handlePreviewSelected}
            className="inline-flex items-center gap-1 text-xs text-accent-beige hover:text-text-primary disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-3 h-3" />
            Preview alert
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {REMINDER_TONE_OPTIONS.map((tone) => {
            const active = s.reminderTone === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                disabled={!audioSupported}
                onClick={() => handleSelectTone(tone.id)}
                className={cn(
                  'rounded-[13px] border p-3 text-left transition-all cursor-pointer disabled:cursor-not-allowed',
                  active
                    ? 'border-accent-beige/45 bg-accent-beige/[0.08]'
                    : 'border-border-subtle bg-bg-input/50 hover:border-border-default'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-text-primary">
                    {tone.label}
                  </span>
                  {active && (
                    <span className="h-2 w-2 rounded-full bg-accent-beige" />
                  )}
                </div>
                <p className="text-[11px] text-text-muted mt-1 leading-snug">
                  {tone.description}
                </p>
              </button>
            );
          })}
        </div>

        {lastPreview && (
          <p className="text-[11px] text-accent-olive-soft">{lastPreview}</p>
        )}
      </div>

      {/* Vibration (Independent) */}
      <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Smartphone className="w-4 h-4 text-[#d4a58b] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-text-primary">Vibration</p>
              <p className="text-[11px] text-text-muted mt-0.5 leading-relaxed">
                Controlled independently from sounds. Applies to app feedback and scheduled notifications.
              </p>
            </div>
          </div>
          <Toggle
            checked={s.vibrationEnabled}
            onChange={(checked) => {
              updateSoundSettings({ vibrationEnabled: checked });
              if (checked && vibrationSupported) {
                triggerVibration(45);
              }
            }}
            label="Enable vibration independently"
          />
        </div>

        {!vibrationSupported && (
          <p className="flex items-start gap-2 text-[11px] text-text-muted pt-2 border-t border-border-subtle leading-relaxed">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              This browser or desktop device does not expose the Vibration API. Your preference is saved and will apply automatically on supported Android devices.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
