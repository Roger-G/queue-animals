import type { AnimalIcon } from '../model/Animal';
import type { Rule } from '../model/Rule';

export class IconRule implements Rule {
  public readonly name: string;
  private readonly icon: AnimalIcon;

  constructor(icon: AnimalIcon) {
    this.icon = icon;
    this.name = `IconRule(${icon})`;
  }

  public check(animal: { icon: AnimalIcon }, _queue: unknown): boolean {
    return animal.icon === this.icon;
  }
}
