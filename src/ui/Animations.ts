export interface EffectState {
  queueFlashId?: string;
  shakeQueueId?: string;
  shakeCardId?: string;
  toast?: string;
  toastUntil?: number;
}

export class Animations {
  private effects: EffectState = {};

  public setQueueFlash(queueId: string): void {
    this.effects.queueFlashId = queueId;
    setTimeout(() => {
      if (this.effects.queueFlashId === queueId) {
        this.effects.queueFlashId = undefined;
      }
    }, 180);
  }

  public setQueueShake(queueId: string): void {
    this.effects.shakeQueueId = queueId;
    setTimeout(() => {
      if (this.effects.shakeQueueId === queueId) {
        this.effects.shakeQueueId = undefined;
      }
    }, 220);
  }

  public setCardShake(cardId: string): void {
    this.effects.shakeCardId = cardId;
    setTimeout(() => {
      if (this.effects.shakeCardId === cardId) {
        this.effects.shakeCardId = undefined;
      }
    }, 220);
  }

  public showToast(text: string, ms = 900): void {
    this.effects.toast = text;
    this.effects.toastUntil = Date.now() + ms;
  }

  public getEffects(): EffectState {
    if (this.effects.toastUntil && Date.now() > this.effects.toastUntil) {
      this.effects.toast = undefined;
      this.effects.toastUntil = undefined;
    }
    return this.effects;
  }
}

export function debugSelfTestAnimations(): void {
  const a = new Animations();
  a.showToast('ok', 10);
  console.log('[SelfTest][Animations] toast=', a.getEffects().toast);
}
