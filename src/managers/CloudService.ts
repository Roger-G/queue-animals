import type { RunStats } from '../model/RunStats';

export class CloudService {
  private openid = '';
  private envId: string;

  constructor(envId: string) {
    this.envId = envId;
  }

  public async initCloud(): Promise<void> {
    try {
      wx.cloud.init({ env: this.envId });
    } catch (err) {
      console.warn('[Cloud] init failed', err);
    }
  }

  public async getOpenId(): Promise<string> {
    try {
      const res = await wx.cloud.callFunction({ name: 'login' });
      this.openid = res?.result?.openid || '';
      return this.openid;
    } catch (err) {
      console.warn('[Cloud] getOpenId failed', err);
      return '';
    }
  }

  public async getDailySeed(): Promise<{ seed: number; baseDifficulty: number }> {
    try {
      const res = await wx.cloud.callFunction({ name: 'dailySeed' });
      return {
        seed: res?.result?.seed || Date.now(),
        baseDifficulty: res?.result?.baseDifficulty || 0.6
      };
    } catch (err) {
      console.warn('[Cloud] getDailySeed failed', err);
      return { seed: Date.now(), baseDifficulty: 0.6 };
    }
  }

  public async submitScore(runStats: RunStats): Promise<void> {
    try {
      await wx.cloud.callFunction({
        name: 'submitScore',
        data: {
          date: runStats.dateKey,
          bestPlaced: runStats.placedCount,
          winCount: runStats.win ? 1 : 0,
          playCount: 1
        }
      });
    } catch (err) {
      console.warn('[Cloud] submitScore failed', err);
    }
  }

  public async getRank(topN = 10): Promise<Array<{ openid: string; bestPlaced: number; winCount: number }>> {
    try {
      const res = await wx.cloud.callFunction({ name: 'getRank', data: { topN } });
      return res?.result?.list || [];
    } catch (err) {
      console.warn('[Cloud] getRank failed', err);
      return [];
    }
  }
}

export function debugSelfTestCloudService(): void {
  console.log('[SelfTest][CloudService] 需在小游戏环境验证云函数调用');
}
