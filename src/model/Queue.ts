import type { Animal } from './Animal';

export interface Queue {
  id: string;
  title: string;
  animals: Animal[];
  maxSize: number;
  ruleLabels: string[];
}

export function createQueue(id: string, title: string, maxSize: number, ruleLabels: string[]): Queue {
  return {
    id,
    title,
    animals: [],
    maxSize,
    ruleLabels
  };
}

export function debugSelfTestQueue(): void {
  const q = createQueue('A', 'Queue A', 6, ['RED']);
  q.animals.push({ id: 'x', color: 'red', icon: 'star' });
  console.log('[SelfTest][Queue] size=', q.animals.length, 'max=', q.maxSize);
}
