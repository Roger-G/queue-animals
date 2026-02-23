import type { Rule } from '../model/Rule';
import type { Queue } from '../model/Queue';

export class CapacityRule implements Rule {
  public readonly name: string;
  private readonly maxSize: number;

  constructor(maxSize: number) {
    this.maxSize = maxSize;
    this.name = `CapacityRule(${maxSize})`;
  }

  public check(_animal: unknown, queue: Queue): boolean {
    return queue.animals.length < Math.min(queue.maxSize, this.maxSize);
  }
}
