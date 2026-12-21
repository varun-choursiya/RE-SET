import type { AppRepository } from '@/services/storage/types';
import {
  IndexedDbRepository,
  isIndexedDbSupported,
} from '@/services/storage/indexedDbAdapter';
import { LocalStorageRepository } from '@/services/storage/localStorageAdapter';

let cachedRepository: AppRepository | null = null;

/**
 * Returns the active local-first persistence repository.
 * Uses IndexedDB (`reset_db`) with safe one-way migration from legacy localStorage
 * (`reset.workspace.v1`, retained untouched as backup). Falls back gracefully to
 * localStorage in restricted browser contexts without IndexedDB.
 */
export function getAppRepository(): AppRepository {
  if (!cachedRepository) {
    cachedRepository = isIndexedDbSupported()
      ? new IndexedDbRepository()
      : new LocalStorageRepository();
  }
  return cachedRepository;
}

export type { AppRepository, StorageBackendKind } from '@/services/storage/types';
