import type { Animal, AnimalColor } from '../model/Animal';
import type { Queue } from '../model/Queue';
import type { Rule } from '../model/Rule';

export class NotAfterRule implements Rule {
  public readonly name: string;
  private readonly disallowColor: AnimalColor;
  private readonly triggerColor: AnimalColor;

  constructor(disallowColorAfterColor: { disallowColor: AnimalColor; afterColor: AnimalColor }) {
    this.disallowColor = disallowColorAfterColor.disallowColor;
    this.triggerColor = disallowColorAfterColor.afterColor;
    this.name = `NotAfterRule(${this.disallowColor} after ${this.triggerColor})`;
  }

  public check(animal: Animal, queue: Queue): boolean {
    if (animal.color !== this.disallowColor) {
      return true;
    }
    const hasTriggerColor = queue.animals.some((item) => item.color === this.triggerColor);
    return !hasTriggerColor;
  }
}
