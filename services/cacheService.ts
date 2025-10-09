import { ProcessedFile } from '../core/types';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresIn: number;
}

class CacheService {
  private cache: Map<string, CacheEntry<any>> = new Map();

  set<T>(key: string, data: T, expiresInMs: number = 300000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiresIn: expiresInMs
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) return null;

    if (Date.now() - entry.timestamp > entry.expiresIn) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  clear(): void {
    this.cache.clear();
  }

  generateKey(agent: string, files: ProcessedFile[], params: any): string {
    const filesHash = files.map(f => `${f.fileName}:${f.sizeBytes}`).join('|');
    const paramsHash = JSON.stringify(params);
    return `${agent}:${filesHash}:${paramsHash}`;
  }
}

export const cacheService = new CacheService();
