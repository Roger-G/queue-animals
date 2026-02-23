import { GameConfig } from '../core/GameConfig';
import type { Animal, AnimalColor, AnimalIcon } from '../model/Animal';
import type { Queue } from '../model/Queue';
import type { DifficultyOutput } from './DifficultyController';

interface QueueDemand {
  id: string;
  loadRatio: number;
}

export class CharacterGenerator {
  private idCounter = 0;
  private rngSeed = Date.now() % 2147483647;

  public setSeed(seed: number): void {
    this.rngSeed = seed || 1;
  }

  public generateBatch(size: number, difficulty: DifficultyOutput, queues: Queue[]): Animal[] {
    const result: Animal[] = [];
    for (let i = 0; i < size; i += 1) {
      result.push(this.generateOne(difficulty, queues));
    }
    return result;
  }

  private generateOne(difficulty: DifficultyOutput, queues: Queue[]): Animal {
    const demands = this.calculateDemand(queues);
    const favoredQueue = demands[0];

    const shouldConflict = this.rand() < difficulty.conflictRate;
    if (shouldConflict && favoredQueue) {
      return this.generateForQueuePressure(favoredQueue.id, difficulty.spawnBias);
    }

    const color = this.pick(GameConfig.content.colors);
    const icon = this.pick(GameConfig.content.icons);
    return this.ensurePlaceable(this.newAnimal(color, icon));
  }

  private generateForQueuePressure(queueId: string, spawnBias: number): Animal {
    const weightedPick = this.rand();
    if (queueId === 'A') {
      const color: AnimalColor = weightedPick < spawnBias ? 'red' : this.pick(GameConfig.content.colors);
      return this.ensurePlaceable(this.newAnimal(color, this.pick(GameConfig.content.icons)));
    }
    if (queueId === 'B') {
      const color: AnimalColor = weightedPick < spawnBias ? 'blue' : this.pick(GameConfig.content.colors);
      return this.ensurePlaceable(this.newAnimal(color, this.pick(GameConfig.content.icons)));
    }

    const icon: AnimalIcon = weightedPick < spawnBias ? 'star' : this.pick(GameConfig.content.icons);
    return this.ensurePlaceable(this.newAnimal(this.pick(GameConfig.content.colors), icon));
  }

  private calculateDemand(queues: Queue[]): QueueDemand[] {
    return queues
      .map((q) => ({ id: q.id, loadRatio: q.maxSize === 0 ? 0 : q.animals.length / q.maxSize }))
      .sort((a, b) => b.loadRatio - a.loadRatio);
  }

  private newAnimal(color: AnimalColor, icon: AnimalIcon): Animal {
    this.idCounter += 1;
    return {
      id: `animal_${this.idCounter}`,
      color,
      icon
    };
  }

  // 关卡1规则下，至少能进入一个队列（A:red / B:blue / C:star）。
  private ensurePlaceable(animal: Animal): Animal {
    if (animal.color === 'red' || animal.color === 'blue' || animal.icon === 'star') {
      return animal;
    }

    if (this.rand() < 0.5) {
      return { ...animal, icon: 'star' };
    }
    return { ...animal, color: this.rand() < 0.5 ? 'red' : 'blue' };
  }

  private pick<T>(arr: T[]): T {
    return arr[Math.floor(this.rand() * arr.length)];
  }

  private rand(): number {
    this.rngSeed = (this.rngSeed * 1103515245 + 12345) % 2147483647;
    return this.rngSeed / 2147483647;
  }
}

export function debugSelfTestCharacterGenerator(): void {
  const gen = new CharacterGenerator();
  gen.setSeed(1024);
  const batch = gen.generateBatch(3, { difficulty: 0.6, conflictRate: 0.5, spawnBias: 0.5 }, [
    { id: 'A', title: 'A', animals: [], maxSize: 6, ruleLabels: [] },
    { id: 'B', title: 'B', animals: [{ id: 'x', color: 'blue', icon: 'moon' }], maxSize: 6, ruleLabels: [] },
    { id: 'C', title: 'C', animals: [], maxSize: 6, ruleLabels: [] }
  ]);
  console.log('[SelfTest][CharacterGenerator] count=', batch.length, 'first=', batch[0].id);
}
