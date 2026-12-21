import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/app/AuthContext';
import { AppProvider, useApp } from '@/app/AppContext';
import { AppRoutes } from '@/app/router';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MigrationModal } from '@/components/layout/MigrationModal';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { useNativeLifecycle } from '@/hooks/useNativeLifecycle';

function AuthenticatedApp() {
  const {
    state,
    isLoading,
    error,
    retryLoad,
    resetWorkspace,
    migrationPrompt,
    resolveMigration,
    exportWorkspaceJson,
    todayKey,
    toggleRoutineStep,
    toggleTask,
  } = useApp();

  useNativeLifecycle({
    todayKey,
    onWidgetToggleStep: toggleRoutineStep,
    onWidgetToggleTask: toggleTask,
  });

  if (isLoading) {
    return <LoadingState label="Preparing your space…" />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => void retryLoad()}
        onResetSample={() => void resetWorkspace('empty')}
      />
    );
  }

  return (
    <>
      <AppShell>
        <AppRoutes />
      </AppShell>
      <MigrationModal
        open={migrationPrompt.open}
        hasRemote={migrationPrompt.hasRemote}
        localIsSample={state?.dataOrigin === 'sample'}
        busy={migrationPrompt.busy}
        onChoose={(choice) => void resolveMigration(choice)}
        onExportBackup={exportWorkspaceJson}
      />
    </>
  );
}

/**
 * Mandatory authentication gate: never flashes the dashboard before Firebase
 * verifies the persisted browserLocalPersistence session.
 * Authenticated users (new and existing) go straight to their dashboard.
 */
function AuthGate() {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <LoadingState label="Verifying your session…" />;
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <AppProvider key={user.uid}>
      <AuthenticatedApp />
    </AppProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </BrowserRouter>
  );
}
