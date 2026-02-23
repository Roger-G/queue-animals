import type { Animal } from './Animal';
import type { Queue } from './Queue';

export interface Rule {
  name: string;
  check(animal: Animal, queue: Queue): boolean;
}
