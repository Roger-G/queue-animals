import type { AnimalColor } from '../model/Animal';
import type { Rule } from '../model/Rule';

export class ColorRule implements Rule {
  public readonly name: string;
  private readonly color: AnimalColor;

  constructor(color: AnimalColor) {
    this.color = color;
    this.name = `ColorRule(${color})`;
  }

  public check(animal: { color: AnimalColor }, _queue: unknown): boolean {
    return animal.color === this.color;
  }
}
