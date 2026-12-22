import { useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Cloud,
  Database,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  UserRound,
  Volume2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { NotificationSettingsPanel } from '@/components/layout/NotificationSettingsPanel';
import { SoundSettingsPanel } from '@/components/layout/SoundSettingsPanel';
import { AccountSettingsPanel } from '@/components/layout/AccountSettingsPanel';
import { cn } from '@/lib/cn';
import { useApp } from '@/app/AppContext';
import { isFirebaseConfigured } from '@/services/firebase/client';

type SettingsTab = 'general' | 'notifications' | 'sound' | 'account';

interface WorkspaceModalProps {
  open: boolean;
  onClose: () => void;
}

const TABS: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: 'general', label: 'General', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  { id: 'notifications', label: 'Alerts', icon: <Bell className="w-3.5 h-3.5" /> },
  { id: 'sound', label: 'Sound', icon: <Volume2 className="w-3.5 h-3.5" /> },
  { id: 'account', label: 'Account', icon: <UserRound className="w-3.5 h-3.5" /> },
];

export function WorkspaceModal({
  open,
  onClose,
}: WorkspaceModalProps) {
  const {
    state,
    storageLabel,
    healthCapabilities,
    settingsTab,
    setSettingsTab,
    updatePreferences,
    resetWorkspace,
    exportWorkspaceJson,
    importWorkspaceJson,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tab = settingsTab;
  const setTab = setSettingsTab;
  const [name, setName] = useState(state?.preferences.displayName ?? '');
  const [waterGoal, setWaterGoal] = useState(String(state?.preferences.waterGoalMl ?? 2500));
  const [stepsGoal, setStepsGoal] = useState(String(state?.preferences.stepsGoal ?? 8000));
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'sample' | 'empty' | null>(null);

  if (!state) return null;

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences({
      displayName: name.trim() || 'You',
      waterGoalMl: Math.max(500, Math.min(6000, Number(waterGoal) || 2500)),
      stepsGoal: Math.max(1000, Math.min(40000, Number(stepsGoal) || 8000)),
    });
    onClose();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      await importWorkspaceJson(text);
      onClose();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Unable to import backup file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Settings & Integrations"
        subtitle="Manage targets, notifications, sound preferences, backups, and bridges."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-5">
          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label="Settings sections"
            className="grid grid-cols-4 gap-1 rounded-full border border-border-subtle bg-bg-input p-1"
          >
            {TABS.map((item) => (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-full py-1.5 sm:py-2 px-1 sm:px-2 text-[10.5px] sm:text-xs font-medium transition-all cursor-pointer whitespace-nowrap min-w-0',
                  tab === item.id
                    ? 'bg-bg-elevated text-text-primary border border-border-default'
                    : 'text-text-secondary border border-transparent hover:text-text-primary'
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {tab === 'notifications' && <NotificationSettingsPanel />}
          {tab === 'sound' && <SoundSettingsPanel />}
          {tab === 'account' && <AccountSettingsPanel />}

          {tab === 'general' && (
            <div className="space-y-6">
              {/* Personal Targets */}
              <form onSubmit={handleSavePrefs} className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
                    Daily Targets
                  </p>
                  <Badge tone={state.dataOrigin === 'sample' ? 'beige' : 'olive'}>
                    {state.dataOrigin === 'sample' ? 'Sample Data Active' : 'Personal Workspace'}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs text-text-secondary">Display name</span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm text-text-primary focus:border-accent-beige/50"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-text-secondary">Water goal (ml)</span>
                    <input
                      type="number"
                      step={100}
                      min={500}
                      max={6000}
                      value={waterGoal}
                      onChange={(e) => setWaterGoal(e.target.value)}
                      className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm text-text-primary tabular-nums focus:border-accent-beige/50"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-text-secondary">Steps goal</span>
                    <input
                      type="number"
                      step={500}
                      min={1000}
                      max={40000}
                      value={stepsGoal}
                      onChange={(e) => setStepsGoal(e.target.value)}
                      className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3 py-2 text-sm text-text-primary tabular-nums focus:border-accent-beige/50"
                    />
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm">
                    Save targets
                  </Button>
                </div>
              </form>

              <hr className="border-border-subtle" />

              {/* Storage & Firebase */}
              <div className="space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
                  Persistence & Cloud Sync
                </p>
                <div className="rounded-[14px] border border-border-subtle bg-bg-input p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm text-text-primary">
                      <Database className="w-4 h-4 text-accent-beige" />
                      <span>{storageLabel}</span>
                    </div>
                    <Badge tone="olive">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-text-secondary pt-1 border-t border-border-subtle">
                    <span className="flex items-center gap-2">
                      <Cloud className="w-3.5 h-3.5 text-text-muted" />
                      Firebase Auth & Firestore
                    </span>
                    <Badge tone={isFirebaseConfigured ? 'olive' : 'beige'}>
                      {isFirebaseConfigured ? 'Configured' : 'Credentials Needed'}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Health Connect */}
              <div className="space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
                  Health Data Providers
                </p>
                <div className="space-y-2">
                  {healthCapabilities.map((cap) => (
                    <div
                      key={cap.id}
                      className="rounded-[14px] border border-border-subtle bg-bg-input p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm text-text-primary">
                          <Activity className="w-4 h-4 text-accent-olive-soft" />
                          {cap.label}
                        </span>
                        <Badge tone={cap.status === 'demo' ? 'beige' : 'neutral'}>
                          {cap.status === 'demo' ? 'Demo Data' : 'Android / Capacitor'}
                        </Badge>
                      </div>
                      <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                        {cap.runtimeNote}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <hr className="border-border-subtle" />

              {/* Data Backup & Reset */}
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.14em] text-text-muted font-medium">
                  Data Controls
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={exportWorkspaceJson}>
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmMode('empty')}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to starter defaults
                  </Button>
                </div>
                {importError && (
                  <p className="text-xs text-[#df968f]">{importError}</p>
                )}
                {state.dataOrigin === 'sample' && (
                  <p className="flex items-start gap-2 text-xs text-text-muted leading-relaxed">
                    <Sparkles className="w-3.5 h-3.5 text-accent-beige shrink-0 mt-0.5" />
                    You are viewing clearly separated sample data so you can explore charts and streaks immediately. Choose “Start blank” when you are ready to track only your real data.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmMode === 'sample'}
        title="Restore sample dataset?"
        description="This replaces your current local workspace with the curated 30-day sample preview dataset."
        confirmLabel="Restore sample"
        onConfirm={() => {
          void resetWorkspace('sample');
          onClose();
        }}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === 'empty'}
        title="Reset to essential starter defaults?"
        description="This clears local history and restores the 12 essential recurring daily activities at 0% progress (no fake data)."
        confirmLabel="Reset to defaults"
        destructive
        onConfirm={() => {
          void resetWorkspace('empty');
          onClose();
        }}
        onCancel={() => setConfirmMode(null)}
      />
    </>
  );
}
