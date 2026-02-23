import type { Animal } from '../model/Animal';
import type { Queue } from '../model/Queue';
import type { EffectState } from './Animations';
import type { HudData } from './HudView';
import { HudView } from './HudView';
import { PopupManager } from './PopupManager';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RenderData {
  queues: Queue[];
  hand: Animal[];
  selectedAnimalId: string | null;
  effects: EffectState;
  hud: HudData;
}

export class CanvasRenderer {
  private canvas: any;
  private ctx: CanvasRenderingContext2D;
  private hudView = new HudView();
  private popupManager: PopupManager;

  private queueRects: Record<string, Rect> = {};
  private cardRects: Record<string, Rect> = {};
  private shuffleRect: Rect = { x: 580, y: 140, w: 140, h: 54 };

  constructor(canvas: any, popupManager: PopupManager) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.popupManager = popupManager;
    this.shuffleRect = this.computeSafeShuffleRect();
  }

  public render(data: RenderData): void {
    this.clear();
    this.drawBackground();
    this.hudView.render(this.ctx, data.hud);
    this.drawShuffleButton();
    this.drawQueues(data.queues, data.effects);
    this.drawHand(data.hand, data.selectedAnimalId, data.effects);
    this.drawToast(data.effects.toast);
    this.drawPopupIfNeeded(data.hud.placedCount);
  }

  public hitQueue(x: number, y: number): string | null {
    const entry = Object.entries(this.queueRects).find(([, r]) => this.contains(r, x, y));
    return entry?.[0] || null;
  }

  public hitCard(x: number, y: number): string | null {
    const entry = Object.entries(this.cardRects).find(([, r]) => this.contains(r, x, y));
    return entry?.[0] || null;
  }

  public isShuffleButton(x: number, y: number): boolean {
    return this.contains(this.shuffleRect, x, y);
  }

  public hitPopupButton(x: number, y: number): string | null {
    const btn = this.popupManager.getButtons().find((item) => this.contains(item, x, y));
    return btn?.id || null;
  }

  private clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private drawBackground(): void {
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, '#f7f3df');
    gradient.addColorStop(1, '#dcefd7');
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private drawShuffleButton(): void {
    this.ctx.save();
    this.roundRect(this.ctx, this.shuffleRect.x, this.shuffleRect.y, this.shuffleRect.w, this.shuffleRect.h, 16);
    this.ctx.fillStyle = '#2e5d50';
    this.ctx.fill();
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '24px sans-serif';
    this.ctx.fillText('打乱', this.shuffleRect.x + 44, this.shuffleRect.y + 36);
    this.ctx.restore();
  }

  private drawQueues(queues: Queue[], effects: EffectState): void {
    const startY = 180;
    const gap = 28;
    const h = 220;
    for (let i = 0; i < queues.length; i += 1) {
      const q = queues[i];
      const y = startY + i * (h + gap);
      const x = 42;
      const w = 666;
      this.queueRects[q.id] = { x, y, w, h };

      const isFlash = effects.queueFlashId === q.id;
      const isShake = effects.shakeQueueId === q.id;
      const dx = isShake ? (Date.now() % 2 === 0 ? -5 : 5) : 0;

      this.ctx.save();
      this.roundRect(this.ctx, x + dx, y, w, h, 20);
      this.ctx.fillStyle = isFlash ? '#c8f4d2' : '#ffffff';
      this.ctx.fill();
      this.ctx.strokeStyle = '#6ea48f';
      this.ctx.lineWidth = 4;
      this.ctx.stroke();

      this.ctx.fillStyle = '#28473d';
      this.ctx.font = '28px sans-serif';
      this.ctx.fillText(`${q.title} (${q.animals.length}/${q.maxSize})`, x + 20 + dx, y + 42);
      this.ctx.font = '22px sans-serif';
      this.ctx.fillText(q.ruleLabels.join(' | '), x + 20 + dx, y + 78);

      this.drawQueueAnimals(q, x + 22 + dx, y + 112);
      this.ctx.restore();
    }
  }

  private drawHand(hand: Animal[], selectedId: string | null, effects: EffectState): void {
    this.cardRects = {};
    const cardW = 130;
    const cardH = 150;
    const gap = 14;
    const totalW = hand.length * cardW + (hand.length - 1) * gap;
    const startX = (this.canvas.width - totalW) / 2;
    const y = 1080;

    hand.forEach((animal, idx) => {
      const x = startX + idx * (cardW + gap);
      this.cardRects[animal.id] = { x, y, w: cardW, h: cardH };

      const selected = selectedId === animal.id;
      const shaking = effects.shakeCardId === animal.id;
      const dx = shaking ? (Date.now() % 2 === 0 ? -4 : 4) : 0;

      this.ctx.save();
      this.roundRect(this.ctx, x + dx, y - (selected ? 16 : 0), cardW, cardH, 18);
      this.ctx.fillStyle = this.colorToFill(animal.color);
      this.ctx.fill();
      this.ctx.strokeStyle = selected ? '#2a5e4e' : '#ffffff';
      this.ctx.lineWidth = selected ? 6 : 3;
      this.ctx.stroke();

      this.ctx.fillStyle = '#223';
      this.ctx.font = '22px sans-serif';
      this.ctx.fillText(this.colorLabel(animal.color), x + 12 + dx, y + 34 - (selected ? 16 : 0));
      this.ctx.font = '40px sans-serif';
      this.ctx.fillText(this.iconGlyph(animal.icon), x + 44 + dx, y + 92 - (selected ? 16 : 0));
      this.ctx.font = '18px sans-serif';
      this.ctx.fillText(this.iconLabel(animal.icon), x + 36 + dx, y + 126 - (selected ? 16 : 0));
      this.ctx.restore();
    });
  }

  private drawToast(text?: string): void {
    if (!text) {
      return;
    }
    this.ctx.save();
    this.roundRect(this.ctx, 220, 1020, 310, 52, 14);
    this.ctx.fillStyle = 'rgba(35,45,44,0.85)';
    this.ctx.fill();
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '26px sans-serif';
    this.ctx.fillText(text, 250, 1054);
    this.ctx.restore();
  }

  private drawPopupIfNeeded(placedCount: number): void {
    const popupType = this.popupManager.getType();
    if (popupType === 'none') {
      return;
    }

    this.ctx.save();
    this.ctx.fillStyle = 'rgba(0,0,0,0.35)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.roundRect(this.ctx, 90, 460, 570, 560, 24);
    this.ctx.fillStyle = '#fffef0';
    this.ctx.fill();
    this.ctx.strokeStyle = '#4c6d62';
    this.ctx.lineWidth = 4;
    this.ctx.stroke();

    this.ctx.fillStyle = '#2b4f45';
    this.ctx.font = '36px sans-serif';

    if (popupType === 'failed') {
      this.ctx.fillText('挑战失败', 280, 540);
      this.ctx.font = '26px sans-serif';
      this.ctx.fillText(`本局进度: ${placedCount}`, 260, 590);
    } else if (popupType === 'success') {
      this.ctx.fillText('挑战成功', 280, 540);
      this.ctx.font = '26px sans-serif';
      this.ctx.fillText(`完成进度: ${placedCount}`, 260, 590);
    } else {
      this.ctx.fillText('今日排行榜', 250, 540);
      this.ctx.font = '24px sans-serif';
      const lines = this.popupManager.getRankLines();
      lines.slice(0, 10).forEach((line, i) => {
        this.ctx.fillText(line, 160, 600 + i * 34);
      });
    }

    this.popupManager.getButtons().forEach((btn) => {
      this.roundRect(this.ctx, btn.x, btn.y, btn.w, btn.h, 12);
      this.ctx.fillStyle = '#5a8f7d';
      this.ctx.fill();
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '24px sans-serif';
      this.ctx.fillText(btn.text, btn.x + 26, btn.y + 36);
    });

    this.ctx.restore();
  }

  private colorToFill(color: string): string {
    if (color === 'red') return '#ffd6d6';
    if (color === 'blue') return '#d8ebff';
    if (color === 'yellow') return '#fff3cf';
    return '#daf6d8';
  }

  private colorLabel(color: string): string {
    if (color === 'red') return '红色';
    if (color === 'blue') return '蓝色';
    if (color === 'yellow') return '黄色';
    return '绿色';
  }

  private iconLabel(icon: string): string {
    if (icon === 'star') return '星星';
    if (icon === 'moon') return '月亮';
    if (icon === 'heart') return '爱心';
    return '四叶草';
  }

  private iconGlyph(icon: string): string {
    if (icon === 'star') return '★';
    if (icon === 'moon') return '☾';
    if (icon === 'heart') return '♥';
    return '♣';
  }

  private drawQueueAnimals(queue: Queue, startX: number, startY: number): void {
    const cellW = 52;
    const cellH = 52;
    const gap = 12;
    const maxShow = Math.min(queue.animals.length, 8);
    for (let i = 0; i < maxShow; i += 1) {
      const item = queue.animals[i];
      const row = Math.floor(i / 4);
      const col = i % 4;
      const x = startX + col * (cellW + gap);
      const y = startY + row * (cellH + gap);

      this.roundRect(this.ctx, x, y, cellW, cellH, 10);
      this.ctx.fillStyle = this.colorToFill(item.color);
      this.ctx.fill();
      this.ctx.strokeStyle = '#5a7a70';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      this.ctx.fillStyle = '#1e3430';
      this.ctx.font = '30px sans-serif';
      this.ctx.fillText(this.iconGlyph(item.icon), x + 15, y + 36);
    }
  }

  private contains(rect: Rect, x: number, y: number): boolean {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private computeSafeShuffleRect(): Rect {
    const defaultRect: Rect = { x: this.canvas.width - 160, y: 140, w: 140, h: 54 };
    try {
      const sys = wx.getSystemInfoSync();
      if (!wx.getMenuButtonBoundingClientRect || !sys.windowWidth) {
        return defaultRect;
      }

      const menu = wx.getMenuButtonBoundingClientRect();
      const scaleX = this.canvas.width / sys.windowWidth;
      const scaleY = this.canvas.height / sys.windowHeight;
      const topSafeY = (menu.bottom + 20) * scaleY;
      return {
        x: this.canvas.width - 160,
        y: Math.max(140, Math.floor(topSafeY)),
        w: 140,
        h: 54
      };
    } catch (_err) {
      return defaultRect;
    }
  }
}

export function debugSelfTestCanvasRenderer(): void {
  console.log('[SelfTest][CanvasRenderer] 需在 Canvas 环境查看渲染');
}
