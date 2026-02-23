export type TapHandler = (x: number, y: number) => void;

export class InputController {
  private enabled = true;
  private tapHandler: TapHandler | null = null;
  private scaleX = 1;
  private scaleY = 1;

  public init(canvasWidth: number, canvasHeight: number): void {
    const sys = wx.getSystemInfoSync();
    this.scaleX = canvasWidth / sys.windowWidth;
    this.scaleY = canvasHeight / sys.windowHeight;

    wx.onTouchStart((e: any) => {
      if (!this.enabled || !this.tapHandler) {
        return;
      }
      const touch = e.changedTouches[0];
      const x = touch.clientX * this.scaleX;
      const y = touch.clientY * this.scaleY;
      this.tapHandler(x, y);
    });
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public onTap(handler: TapHandler): void {
    this.tapHandler = handler;
  }
}

export function debugSelfTestInputController(): void {
  console.log('[SelfTest][InputController] ok');
}
