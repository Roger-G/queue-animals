import { GameConfig } from '../core/GameConfig';
import type { LocalStats } from '../model/RunStats';

export interface DifficultyOutput {
  difficulty: number;
  conflictRate: number;
  spawnBias: number;
}

export class DifficultyController {
  private placedCount = 0;
  private failNearWinCount = 0;
  private earlyFailCount = 0;
  private recentWinRate = 0;

  public loadFromLocalStats(stats: LocalStats): void {
    const recent = stats.recentResults.slice(-GameConfig.difficulty.recentWindowSize);
    const wins = recent.filter(Boolean).length;
    this.recentWinRate = recent.length ? wins / recent.length : 0;
  }

  public updateRunSnapshot(placedCount: number): void {
    this.placedCount = placedCount;
  }

  public onRunEnd(win: boolean, placedCount: number): void {
    this.placedCount = placedCount;
    const nearWinLine = GameConfig.gameplay.targetPlaced * GameConfig.difficulty.nearWinThresholdRatio;
    const earlyFailLine = GameConfig.gameplay.targetPlaced * GameConfig.difficulty.earlyFailThresholdRatio;
    if (!win && placedCount >= nearWinLine) {
      this.failNearWinCount += 1;
    }
    if (!win && placedCount <= earlyFailLine) {
      this.earlyFailCount += 1;
    }
  }

  public getOutput(): DifficultyOutput {
    const d = this.computeDifficulty();
    const conflictRate =
      GameConfig.difficulty.conflictRateMin +
      d * (GameConfig.difficulty.conflictRateMax - GameConfig.difficulty.conflictRateMin);
    const spawnBias =
      GameConfig.difficulty.spawnBiasMin +
      d * (GameConfig.difficulty.spawnBiasMax - GameConfig.difficulty.spawnBiasMin);

    return {
      difficulty: d,
      conflictRate,
      spawnBias
    };
  }

  private computeDifficulty(): number {
    const base = GameConfig.difficulty.defaultDifficulty;

    // 难度调节：胜率高则提升，早期失败多则降低，临近胜利失败略升，形成可调闭环。
    const winAdjust = (this.recentWinRate - 0.12) * 0.8;
    const earlyFailAdjust = -Math.min(this.earlyFailCount, 5) * 0.05;
    const nearWinAdjust = Math.min(this.failNearWinCount, 5) * 0.03;
    const progressAdjust = (this.placedCount / GameConfig.gameplay.targetPlaced) * 0.05;

    const raw = base + winAdjust + earlyFailAdjust + nearWinAdjust + progressAdjust;
    return Math.max(GameConfig.difficulty.minDifficulty, Math.min(GameConfig.difficulty.maxDifficulty, raw));
  }
}

export function debugSelfTestDifficultyController(): void {
  const dc = new DifficultyController();
  dc.loadFromLocalStats({ bestPlaced: 20, totalPlays: 10, totalWins: 1, recentResults: [false, true, false, false] });
  dc.updateRunSnapshot(12);
  const out = dc.getOutput();
  console.log('[SelfTest][DifficultyController] d=', out.difficulty.toFixed(2), 'conflict=', out.conflictRate.toFixed(2));
}
