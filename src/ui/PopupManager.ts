export type PopupType = 'none' | 'failed' | 'success' | 'rank';

export interface PopupButton {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class PopupManager {
  private type: PopupType = 'none';
  private rankLines: string[] = [];

  public show(type: PopupType): void {
    this.type = type;
  }

  public hide(): void {
    this.type = 'none';
  }

  public getType(): PopupType {
    return this.type;
  }

  public setRankLines(lines: string[]): void {
    this.rankLines = lines;
  }

  public getRankLines(): string[] {
    return this.rankLines;
  }

  public getButtons(): PopupButton[] {
    if (this.type === 'failed') {
      return [
        { id: 'restart', text: '再来一局', x: 200, y: 720, w: 160, h: 56 },
        { id: 'revive', text: '广告复活', x: 380, y: 720, w: 170, h: 56 },
        { id: 'expand', text: '扩容+1', x: 280, y: 790, w: 170, h: 56 },
        { id: 'rank', text: '排行榜', x: 280, y: 860, w: 170, h: 56 }
      ];
    }
    if (this.type === 'success') {
      return [
        { id: 'restart', text: '再来一局', x: 220, y: 760, w: 150, h: 56 },
        { id: 'rank', text: '排行榜', x: 390, y: 760, w: 150, h: 56 }
      ];
    }
    if (this.type === 'rank') {
      return [{ id: 'closeRank', text: '关闭', x: 300, y: 950, w: 150, h: 56 }];
    }
    return [];
  }
}

export function debugSelfTestPopupManager(): void {
  const p = new PopupManager();
  p.show('failed');
  console.log('[SelfTest][PopupManager] btns=', p.getButtons().length);
}
