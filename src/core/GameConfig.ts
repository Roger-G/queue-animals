import type { AnimalColor, AnimalIcon } from '../model/Animal';

export interface SpawnWeights {
  favoredQueueWeight: number;
  neutralWeight: number;
}

export const GameConfig = {
  gameName: '排队小动物',
  canvas: {
    width: 750,
    height: 1334
  },
  env: {
    cloudEnvId: '<你自己的 envId>',
    rewardedAdUnitId: '<你自己的 adUnitId>'
  },
  gameplay: {
    queueCount: 3,
    queueMaxSize: 6,
    queueDangerThreshold: 5,
    targetPlaced: 30,
    handSize: 5,
    startingLives: 1
  },
  difficulty: {
    recentWindowSize: 10,
    defaultDifficulty: 0.6,
    minDifficulty: 0.1,
    maxDifficulty: 1,
    nearWinThresholdRatio: 0.8,
    earlyFailThresholdRatio: 0.3,
    conflictRateMin: 0.15,
    conflictRateMax: 0.7,
    spawnBiasMin: 0,
    spawnBiasMax: 0.75,
    spawnWeights: {
      favoredQueueWeight: 0.62,
      neutralWeight: 0.19
    } as SpawnWeights
  },
  content: {
    colors: ['red', 'blue', 'yellow', 'green'] as AnimalColor[],
    icons: ['star', 'moon', 'heart', 'clover'] as AnimalIcon[]
  },
  timing: {
    toastMs: 900,
    shakeMs: 220,
    popupFadeMs: 180
  }
};

export function debugSelfTestGameConfig(): void {
  console.log('[SelfTest][GameConfig] target=', GameConfig.gameplay.targetPlaced, 'max=', GameConfig.gameplay.queueMaxSize);
}
