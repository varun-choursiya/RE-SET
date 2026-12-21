import { DemoHealthProvider } from '@/services/health/demoHealthProvider';
import { GoogleHealthConnectProvider } from '@/services/health/healthConnectProvider';
import type { HealthProvider, HealthProviderCapability } from '@/services/health/types';

const demoProvider = new DemoHealthProvider();
const healthConnectProvider = new GoogleHealthConnectProvider();

export function getActiveHealthProvider(): HealthProvider {
  if (healthConnectProvider.getCapability().canSyncInCurrentRuntime) {
    return healthConnectProvider;
  }
  return demoProvider;
}

export function getAllHealthCapabilities(): HealthProviderCapability[] {
  return [
    demoProvider.getCapability(),
    healthConnectProvider.getCapability(),
  ];
}

export type {
  DailyHealthSnapshot,
  HealthConnectionStatus,
  HealthProvider,
  HealthProviderCapability,
  HealthProviderId,
} from '@/services/health/types';
