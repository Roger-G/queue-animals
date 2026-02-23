import type { LocalStats } from '../model/RunStats';

const KEY = 'queue_animals_local_stats_v1';

export class StorageManager {
  public loadLocalStats(): LocalStats {
    const defaultStats: LocalStats = {
      bestPlaced: 0,
      totalPlays: 0,
      totalWins: 0,
      recentResults: []
    };

    try {
      const raw = wx.getStorageSync(KEY);
      if (!raw) {
        return defaultStats;
      }
      return { ...defaultStats, ...raw };
    } catch (err) {
      console.warn('[Storage] load failed', err);
      return defaultStats;
    }
  }

  public saveLocalStats(stats: LocalStats): void {
    try {
      wx.setStorageSync(KEY, stats);
    } catch (err) {
      console.warn('[Storage] save failed', err);
    }
  }
}

export function debugSelfTestStorageManager(): void {
  const sm = new StorageManager();
  const stats = sm.loadLocalStats();
  console.log('[SelfTest][StorageManager] best=', stats.bestPlaced, 'plays=', stats.totalPlays);
}
