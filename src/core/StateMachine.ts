export type GameState =
  | 'INIT'
  | 'READY'
  | 'PLAYING'
  | 'ALMOST_FAIL'
  | 'FAILED'
  | 'SUCCESS'
  | 'PAUSE';

type StateListener = (state: GameState, prev: GameState) => void;

const transitions: Record<GameState, GameState[]> = {
  INIT: ['READY', 'PAUSE'],
  READY: ['PLAYING', 'PAUSE'],
  PLAYING: ['ALMOST_FAIL', 'FAILED', 'SUCCESS', 'PAUSE'],
  ALMOST_FAIL: ['PLAYING', 'FAILED', 'PAUSE'],
  FAILED: ['READY', 'PAUSE'],
  SUCCESS: ['READY', 'PAUSE'],
  PAUSE: ['READY', 'PLAYING', 'ALMOST_FAIL', 'FAILED', 'SUCCESS']
};

export class StateMachine {
  private state: GameState = 'INIT';
  private beforePauseState: GameState = 'INIT';
  private listeners: StateListener[] = [];

  public getState(): GameState {
    return this.state;
  }

  public onChange(listener: StateListener): void {
    this.listeners.push(listener);
  }

  public canGo(next: GameState): boolean {
    return transitions[this.state].includes(next);
  }

  public go(next: GameState): boolean {
    if (!this.canGo(next)) {
      return false;
    }
    const prev = this.state;
    if (next === 'PAUSE') {
      this.beforePauseState = prev;
    }
    this.state = next;
    this.listeners.forEach((listener) => listener(next, prev));
    return true;
  }

  public resumeFromPause(): boolean {
    if (this.state !== 'PAUSE') {
      return false;
    }
    const prev = this.state;
    this.state = this.beforePauseState;
    this.listeners.forEach((listener) => listener(this.state, prev));
    return true;
  }
}

export function debugSelfTestStateMachine(): void {
  const sm = new StateMachine();
  const result = sm.go('READY') && sm.go('PLAYING') && sm.go('ALMOST_FAIL') && sm.go('PLAYING');
  console.log('[SelfTest][StateMachine] transition=', result, 'state=', sm.getState());
}
