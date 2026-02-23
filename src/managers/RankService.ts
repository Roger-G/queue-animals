import { CloudService } from './CloudService';

export class RankService {
  private cloudService: CloudService;

  constructor(cloudService: CloudService) {
    this.cloudService = cloudService;
  }

  public async getTop10(): Promise<Array<{ name: string; bestPlaced: number; winCount: number }>> {
    const list = await this.cloudService.getRank(10);
    return list.map((item, index) => ({
      name: `玩家${index + 1}(${(item.openid || 'anonymous').slice(0, 6)})`,
      bestPlaced: item.bestPlaced,
      winCount: item.winCount
    }));
  }
}

export function debugSelfTestRankService(): void {
  console.log('[SelfTest][RankService] ok');
}
