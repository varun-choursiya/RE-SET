import { Moon, Sun } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { calculateSleepDuration } from '@/lib/schedule';
import type { SleepEntry } from '@/types/domain';

interface SleepScheduleCardProps {
  sleep: SleepEntry;
  onUpdateSleep: (patch: Partial<SleepEntry>) => void;
}

export function SleepScheduleCard({
  sleep,
  onUpdateSleep,
}: SleepScheduleCardProps) {
  const duration = calculateSleepDuration(
    sleep.intendedBedtime,
    sleep.intendedWakeTime
  );

  return (
    <Card className="flex flex-col justify-between gap-4">
      <CardHeader
        eyebrow="Sleep & Recovery"
        title="Sleep schedule"
        subtitle="Tracked as recovery — not counted as an ordinary daily task."
        action={
          <Badge tone="dusk" className="font-mono">
            {duration.label} est.
          </Badge>
        }
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="block">
          <span className="text-[11px] text-text-muted flex items-center gap-1.5 mb-1.5">
            <Moon className="w-3 h-3 text-accent-dusk" />
            Intended bedtime
          </span>
          <TimePickerField
            value={sleep.intendedBedtime}
            label="Intended bedtime"
            allowClear={false}
            onChange={(val) => onUpdateSleep({ intendedBedtime: val })}
            className="w-full rounded-[12px] px-3 py-2.5 text-sm"
          />
        </div>
        <div className="block">
          <span className="text-[11px] text-text-muted flex items-center gap-1.5 mb-1.5">
            <Sun className="w-3 h-3 text-accent-beige" />
            Wake-up time
          </span>
          <TimePickerField
            value={sleep.intendedWakeTime}
            label="Wake-up time"
            allowClear={false}
            onChange={(val) => onUpdateSleep({ intendedWakeTime: val })}
            className="w-full rounded-[12px] px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      <p className="text-[11px] text-text-muted leading-relaxed">
        Target: 7–9 hours of restful sleep. Adjusting your schedule here updates today’s sleep estimate immediately.
      </p>
    </Card>
  );
}
