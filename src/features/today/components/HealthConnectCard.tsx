import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  HeartPulse,
  Moon,
  RefreshCw,
  Scale,
  Smartphone,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  ResetHealthConnect,
  isNativeAndroid,
  type HealthConnectAvailability,
  type NativeHealthDailyResult,
} from '@/services/native/bridge';
import type { ISODateKey } from '@/types/domain';

interface HealthConnectCardProps {
  dateKey: ISODateKey;
  onStepsSynced?: (steps: number) => void;
}

function formatSleep(minutes: number | null): string {
  if (minutes === null) return 'Unavailable';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

function formatHealthSources(rawSources: string[]): string[] {
  const labels = new Set<string>();
  for (const pkg of rawSources) {
    const lower = pkg.toLowerCase();
    if (lower.includes('shealth') || lower.includes('samsung.android.app.health')) {
      labels.add('Samsung Health');
    } else if (lower.includes('apps.fitness')) {
      labels.add('Google Fit');
    } else if (lower.includes('healthconnect') && lower.includes('phone')) {
      labels.add('Phone sensors');
    } else if (lower.includes('healthconnect') || lower.includes('healthdata')) {
      labels.add('Health Connect');
    } else if (lower.includes('garmin')) {
      labels.add('Garmin');
    } else if (lower.includes('fitbit')) {
      labels.add('Fitbit');
    } else if (lower.includes('strava')) {
      labels.add('Strava');
    } else if (lower.includes('oura')) {
      labels.add('Oura');
    } else if (lower.includes('mi.health') || lower.includes('xiaomi') || lower.includes('zepp')) {
      labels.add('Mi Fitness / Zepp');
    } else {
      // Never leak raw reverse-DNS package paths into the UI
      labels.add('Connected app');
    }
  }
  return Array.from(labels);
}

export function HealthConnectCard({ dateKey, onStepsSynced }: HealthConnectCardProps) {
  const isAndroid = isNativeAndroid();
  const [availability, setAvailability] = useState<HealthConnectAvailability>(
    isAndroid ? 'AVAILABLE' : 'BROWSER_UNSUPPORTED'
  );
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [hasPermissions, setHasPermissions] = useState<boolean>(false);
  const [permSummary, setPermSummary] = useState<{ granted: number; total: number } | null>(null);
  const [data, setData] = useState<NativeHealthDailyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (!isAndroid) return;
    try {
      const avail = await ResetHealthConnect.checkAvailability();
      setAvailability(avail.status);
      setStatusMessage(avail.message);
      if (avail.status === 'AVAILABLE') {
        const perms = await ResetHealthConnect.checkPermissions();
        setHasPermissions(perms.granted.length > 0);
        setPermSummary({
          granted: perms.granted.length,
          total: perms.granted.length + perms.missing.length,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check Health Connect status.');
    }
  }, [isAndroid]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const handleSync = useCallback(async () => {
    if (!isAndroid) return;
    setBusy(true);
    setError(null);
    try {
      const avail = await ResetHealthConnect.checkAvailability();
      setAvailability(avail.status);
      setStatusMessage(avail.message);
      if (avail.status !== 'AVAILABLE') return;

      let perms = await ResetHealthConnect.checkPermissions();
      if (perms.granted.length === 0 || perms.missing.length > 0) {
        const req = await ResetHealthConnect.requestPermissions();
        perms = await ResetHealthConnect.checkPermissions();
        if (perms.granted.length === 0 && !req.granted) {
          setHasPermissions(false);
          setPermSummary({
            granted: perms.granted.length,
            total: perms.granted.length + perms.missing.length,
          });
          setStatusMessage(
            'Permissions were not granted. Open Health Connect Settings → App permissions → RE:SET and allow all Read permissions.'
          );
          return;
        }
      }
      setHasPermissions(perms.granted.length > 0);
      setPermSummary({
        granted: perms.granted.length,
        total: perms.granted.length + perms.missing.length,
      });

      const snapshot = await ResetHealthConnect.readDailyHealth({ dateKey });
      setData(snapshot);
      const anyMetric =
        snapshot.stepsCount !== null ||
        snapshot.distanceMeters !== null ||
        snapshot.activeCaloriesKcal !== null ||
        snapshot.exerciseMinutes !== null ||
        snapshot.avgHeartRateBpm !== null ||
        snapshot.sleepMinutes !== null ||
        snapshot.latestWeightKg !== null;
      if (!anyMetric) {
        setStatusMessage(
          `Connected (${perms.granted.length}/${perms.granted.length + perms.missing.length} permissions), but Health Connect returned no records for ${dateKey}. Make sure Samsung Health → Settings → Health Connect sync is turned ON.`
        );
      } else {
        setStatusMessage(`Synced from Health Connect (${perms.granted.length}/${perms.granted.length + perms.missing.length} permissions active).`);
      }
      if (snapshot.stepsCount !== null && onStepsSynced) {
        onStepsSynced(snapshot.stepsCount);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Health Connect sync failed.');
    } finally {
      setBusy(false);
    }
  }, [dateKey, isAndroid, onStepsSynced]);

  const handleOpenInstallOrSettings = useCallback(async () => {
    if (!isAndroid) return;
    try {
      await ResetHealthConnect.openHealthConnectInstall();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open Health Connect.');
    }
  }, [isAndroid]);

  const handleOpenSamsungHealth = useCallback(async () => {
    if (!isAndroid) return;
    try {
      await ResetHealthConnect.openSamsungHealthGuidance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open Samsung Health.');
    }
  }, [isAndroid]);

  if (!isAndroid) {
    return (
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[11px] bg-bg-input border border-border-subtle flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4 text-accent-beige" />
          </div>
          <div>
            <p className="text-xs font-medium text-text-primary">
              Health Connect &amp; Samsung Health
            </p>
            <p className="text-[11px] text-text-muted leading-relaxed mt-0.5">
              Browser apps cannot read Android Health Connect. Open the installed RE:SET Android app on your phone to sync real Samsung Health records.
            </p>
          </div>
        </div>
        <Badge tone="neutral" className="self-start sm:self-center shrink-0">
          Android App Only
        </Badge>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <CardHeader
        eyebrow="Health Connect · Samsung Health"
        title="Connected wellness data"
        action={
          <Badge tone={hasPermissions ? 'olive' : 'beige'}>
            {availability !== 'AVAILABLE'
              ? availability.replace('_', ' ')
              : hasPermissions
              ? permSummary
                ? `Connected ${permSummary.granted}/${permSummary.total}`
                : 'Connected'
              : 'Not linked'}
          </Badge>
        }
      />

      {statusMessage && (
        <p className="text-[12px] text-text-muted leading-relaxed">{statusMessage}</p>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-[12px] border border-danger/40 bg-danger/10 px-3 py-2 text-[12px] text-[#ebb2ac]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <MetricTile
            label="Steps"
            value={data.stepsCount !== null ? data.stepsCount.toLocaleString() : 'Unavailable'}
          />
          <MetricTile
            label="Distance"
            value={
              data.distanceMeters !== null
                ? `${(data.distanceMeters / 1000).toFixed(2)} km`
                : 'Unavailable'
            }
          />
          <MetricTile
            label="Active kcal"
            value={
              data.activeCaloriesKcal !== null ? `${data.activeCaloriesKcal} kcal` : 'Unavailable'
            }
          />
          <MetricTile
            label="Active min"
            value={
              data.exerciseMinutes !== null ? `${data.exerciseMinutes} min` : 'Unavailable'
            }
            icon={<Activity className="w-3 h-3 text-accent-olive" />}
          />
          <MetricTile
            label="Sleep"
            value={formatSleep(data.sleepMinutes)}
            icon={<Moon className="w-3 h-3 text-accent-beige" />}
          />
          <MetricTile
            label="Avg HR"
            value={data.avgHeartRateBpm !== null ? `${data.avgHeartRateBpm} bpm` : 'Unavailable'}
            icon={<HeartPulse className="w-3 h-3 text-accent-clay" />}
          />
          {data.latestWeightKg !== null && (
            <MetricTile
              label="Weight"
              value={`${data.latestWeightKg} kg`}
              icon={<Scale className="w-3 h-3 text-accent-beige" />}
            />
          )}
        </div>
      )}

      <p className="text-[11px] text-text-muted leading-relaxed">
        Samsung Health tip: open <span className="text-text-secondary">Samsung Health → Settings → Health Connect</span> and turn on sync for the metrics you want RE:SET to read.
        {data?.lastSyncedAt && (
          <span className="block mt-1 font-mono text-[10px] text-text-muted">
            Last synced: {new Date(data.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {(() => {
              const friendly = formatHealthSources(data.sources);
              return friendly.length > 0 ? ` · ${friendly.join(', ')}` : '';
            })()}
          </span>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {availability === 'AVAILABLE' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSync()}
            className="h-9 px-4 rounded-full bg-accent-beige text-bg-base text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            {hasPermissions ? 'Sync now' : 'Connect Health Connect'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleOpenInstallOrSettings()}
            className="h-9 px-4 rounded-full bg-accent-beige text-bg-base text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {availability === 'UPDATE_REQUIRED' ? 'Update Health Connect' : 'Install Health Connect'}
          </button>
        )}
        {availability === 'AVAILABLE' && (
          <button
            type="button"
            onClick={() => void handleOpenInstallOrSettings()}
            className="h-9 px-3.5 rounded-full border border-border-default bg-bg-input text-xs text-text-secondary hover:text-text-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Permissions
          </button>
        )}
        <button
          type="button"
          onClick={() => void handleOpenSamsungHealth()}
          className="h-9 px-3.5 rounded-full border border-border-default bg-bg-input text-xs text-text-secondary hover:text-text-primary inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Samsung Health
        </button>
      </div>
    </Card>
  );
}

function MetricTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  const unavailable = value === 'Unavailable';
  return (
    <div className="rounded-[12px] border border-border-subtle bg-bg-input/60 px-3 py-2.5">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-text-muted">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={`mt-1 text-sm font-mono tabular-nums ${
          unavailable ? 'text-text-muted text-[12px]' : 'text-text-primary'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
