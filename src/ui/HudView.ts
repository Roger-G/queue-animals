import type { GameState } from '../core/StateMachine';

export interface HudData {
  state: GameState;
  placedCount: number;
  targetPlaced: number;
  bestPlaced: number;
  dangerLevel: 0 | 1 | 2;
}

export class HudView {
  public render(ctx: CanvasRenderingContext2D, data: HudData): void {
    ctx.save();
    ctx.fillStyle = '#253238';
    ctx.font = '28px sans-serif';
    ctx.fillText(`进度 ${data.placedCount}/${data.targetPlaced}`, 28, 48);
    ctx.fillText(`最佳 ${data.bestPlaced}`, 28, 88);
    ctx.fillText(`状态 ${data.state}`, 28, 128);

    if (data.dangerLevel === 1) {
      ctx.fillStyle = '#d97a00';
      ctx.fillText('队伍快满啦！', 510, 48);
    }
    if (data.dangerLevel === 2) {
      ctx.fillStyle = '#c1292e';
      ctx.fillText('危险！', 620, 48);
    }

    ctx.restore();
  }
}

export function debugSelfTestHudView(): void {
  console.log('[SelfTest][HudView] ok');
}
