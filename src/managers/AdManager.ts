export type RewardType = 'revive' | 'expand' | 'shuffle';

export class AdManager {
  private ad: any = null;
  private loaded = false;

  public loadRewarded(adUnitId: string): void {
    if (!wx.createRewardedVideoAd) {
      console.log('[Ad] 当前环境不支持激励广告，使用 fallback');
      return;
    }

    try {
      this.ad = wx.createRewardedVideoAd({ adUnitId });
      this.ad.onLoad(() => {
        this.loaded = true;
      });
      this.ad.onError((err: unknown) => {
        this.loaded = false;
        console.warn('[Ad] load error', err);
      });
    } catch (err) {
      console.warn('[Ad] init failed', err);
      this.ad = null;
    }
  }

  public async showReward(type: RewardType): Promise<boolean> {
    if (!this.ad || !this.loaded) {
      console.log(`[Ad] fallback reward => ${type}`);
      return true;
    }

    return new Promise((resolve) => {
      const finish = (ok: boolean): void => {
        this.ad.offClose(onClose);
        resolve(ok);
      };

      const onClose = (res: { isEnded: boolean } | undefined): void => {
        finish(!!res?.isEnded);
      };

      this.ad.onClose(onClose);
      this.ad.show().catch(() => {
        this.ad
          .load()
          .then(() => this.ad.show())
          .catch(() => finish(false));
      });
    });
  }
}

export function debugSelfTestAdManager(): void {
  console.log('[SelfTest][AdManager] 开发者工具通常会走 fallback');
}
