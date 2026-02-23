export interface RunStats {
  dateKey: string;
  placedCount: number;
  win: boolean;
  playCount: number;
  winCount: number;
}

export interface LocalStats {
  bestPlaced: number;
  totalPlays: number;
  totalWins: number;
  recentResults: boolean[];
}

export function debugSelfTestRunStats(): void {
  const s: RunStats = {
    dateKey: '2026-02-22',
    placedCount: 12,
    win: false,
    playCount: 1,
    winCount: 0
  };
  console.log('[SelfTest][RunStats] ok:', s.dateKey, s.placedCount);
}
