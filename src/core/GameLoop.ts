export class GameLoop {
  private running = false;
  private lastTime = 0;
  private rafId = 0;
  private readonly update: (dt: number) => void;
  private readonly render: () => void;

  constructor(update: (dt: number) => void, render: () => void) {
    this.update = update;
    this.render = render;
  }

  public start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTime = Date.now();
    this.tick();
  }

  public stop(): void {
    this.running = false;
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
  }

  private tick = (): void => {
    if (!this.running) {
      return;
    }

    const now = Date.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.update(dt);
    this.render();

    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      setTimeout(this.tick, 16);
    }
  };
}

export function debugSelfTestGameLoop(): void {
  let count = 0;
  const loop = new GameLoop(() => {
    count += 1;
    if (count > 2) {
      loop.stop();
      console.log('[SelfTest][GameLoop] tick=', count);
    }
  }, () => undefined);
  loop.start();
}
