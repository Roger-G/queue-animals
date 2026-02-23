import type { Animal } from '../model/Animal';
import type { Queue } from '../model/Queue';
import type { Rule } from '../model/Rule';

export class RuleEngine {
  private queueRules = new Map<string, Rule[]>();
  private globalRules: Rule[] = [];

  public setQueueRules(queueId: string, rules: Rule[]): void {
    this.queueRules.set(queueId, rules);
  }

  public setGlobalRules(rules: Rule[]): void {
    this.globalRules = [...rules];
  }

  public validate(animal: Animal, queue: Queue): boolean {
    const rules = [...this.globalRules, ...(this.queueRules.get(queue.id) || [])];
    return rules.every((rule) => rule.check(animal, queue));
  }

  public getRuleNames(queueId: string): string[] {
    const queueSpecific = this.queueRules.get(queueId) || [];
    return [...this.globalRules, ...queueSpecific].map((rule) => rule.name);
  }
}

export function debugSelfTestRuleEngine(): void {
  const engine = new RuleEngine();
  const queue: Queue = { id: 'A', title: 'A', animals: [], maxSize: 2, ruleLabels: [] };
  const colorRule: Rule = { name: 'RedOnly', check: (animal) => animal.color === 'red' };
  engine.setQueueRules('A', [colorRule]);
  const can = engine.validate({ id: '1', color: 'red', icon: 'moon' }, queue);
  const cannot = engine.validate({ id: '2', color: 'blue', icon: 'moon' }, queue);
  console.log('[SelfTest][RuleEngine] can=', can, 'cannot=', !cannot);
}
