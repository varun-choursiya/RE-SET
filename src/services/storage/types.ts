import type { AppState } from '@/types/domain';

export type StorageBackendKind = 'indexed-db' | 'local-storage' | 'firebase';

export interface AppRepository {
  readonly kind: StorageBackendKind;
  readonly label: string;
  load(): Promise<AppState>;
  save(state: AppState): Promise<void>;
  reset(mode: 'sample' | 'empty'): Promise<AppState>;
  exportSnapshot(state: AppState): string;
  importSnapshot(rawJson: string): Promise<AppState>;
}
