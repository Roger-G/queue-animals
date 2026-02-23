export type AnimalColor = 'red' | 'blue' | 'yellow' | 'green';
export type AnimalIcon = 'star' | 'moon' | 'heart' | 'clover';

export interface Animal {
  id: string;
  color: AnimalColor;
  icon: AnimalIcon;
}

export function debugSelfTestAnimal(): void {
  const a: Animal = { id: 'a1', color: 'red', icon: 'star' };
  console.log('[SelfTest][Animal] ok:', a.id, a.color, a.icon);
}
