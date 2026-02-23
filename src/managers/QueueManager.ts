import { GameConfig } from '../core/GameConfig';
import type { Animal } from '../model/Animal';
import { createQueue, type Queue } from '../model/Queue';
import { CapacityRule } from '../rules/CapacityRule';
import { ColorRule } from '../rules/ColorRule';
import { IconRule } from '../rules/IconRule';
import { RuleEngine } from '../rules/RuleEngine';

export interface PlaceResult {
  ok: boolean;
  reason?: string;
  queue?: Queue;
}

export class QueueManager {
  private queues: Queue[] = [];
  private ruleEngine: RuleEngine;

  constructor(maxSize: number = GameConfig.gameplay.queueMaxSize) {
    this.ruleEngine = new RuleEngine();
    this.reset(maxSize);
  }

  public reset(maxSize: number = GameConfig.gameplay.queueMaxSize): void {
    this.queues = [
      createQueue('A', '红色队', maxSize, ['仅红色']),
      createQueue('B', '蓝色队', maxSize, ['仅蓝色']),
      createQueue('C', '星星队', maxSize, ['仅星星图标'])
    ];

    this.ruleEngine.setGlobalRules([new CapacityRule(maxSize)]);
    this.ruleEngine.setQueueRules('A', [new ColorRule('red')]);
    this.ruleEngine.setQueueRules('B', [new ColorRule('blue')]);
    this.ruleEngine.setQueueRules('C', [new IconRule('star')]);
  }

  public getQueues(): Queue[] {
    return this.queues;
  }

  public setQueueMaxSize(queueId: string, maxSize: number): void {
    const queue = this.queues.find((q) => q.id === queueId);
    if (queue) {
      queue.maxSize = maxSize;
    }
  }

  public popLastAnimal(queueId: string): Animal | undefined {
    const queue = this.queues.find((q) => q.id === queueId);
    return queue?.animals.pop();
  }

  public consumeTailPatternStreak(
    queueId: string,
    minStreak: number
  ): { queueId: string; removed: number; color: string; icon: string } | null {
    const queue = this.queues.find((q) => q.id === queueId);
    if (!queue || queue.animals.length < minStreak) {
      return null;
    }

    const last = queue.animals[queue.animals.length - 1];
    const tailColor = last.color;
    const tailIcon = last.icon;
    let streak = 1;
    for (let i = queue.animals.length - 2; i >= 0; i -= 1) {
      if (queue.animals[i].color !== tailColor || queue.animals[i].icon !== tailIcon) {
        break;
      }
      streak += 1;
    }

    if (streak < minStreak) {
      return null;
    }

    queue.animals.splice(queue.animals.length - streak, streak);
    return { queueId, removed: streak, color: tailColor, icon: tailIcon };
  }

  public tryPlace(animal: Animal, queueId: string): PlaceResult {
    const queue = this.queues.find((q) => q.id === queueId);
    if (!queue) {
      return { ok: false, reason: '队伍不存在' };
    }

    const valid = this.ruleEngine.validate(animal, queue);
    if (!valid) {
      return { ok: false, reason: '这队不收它~', queue };
    }

    queue.animals.push(animal);
    return { ok: true, queue };
  }

  public getDangerLevel(): 0 | 1 | 2 {
    const hasFull = this.queues.some((q) => q.animals.length >= q.maxSize);
    if (hasFull) {
      return 2;
    }
    const hasAlmost = this.queues.some(
      (q) => q.animals.length >= Math.max(GameConfig.gameplay.queueDangerThreshold, q.maxSize - 1)
    );
    if (hasAlmost) {
      return 1;
    }
    return 0;
  }
}

export function debugSelfTestQueueManager(): void {
  const manager = new QueueManager(2);
  const ok = manager.tryPlace({ id: 'a', color: 'red', icon: 'moon' }, 'A').ok;
  const bad = manager.tryPlace({ id: 'b', color: 'green', icon: 'moon' }, 'A').ok;
  console.log('[SelfTest][QueueManager] good=', ok, 'badRejected=', !bad);
}
