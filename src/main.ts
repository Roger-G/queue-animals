import { GameConfig } from './core/GameConfig';
import { GameLoop } from './core/GameLoop';
import { StateMachine, type GameState } from './core/StateMachine';
import type { Animal } from './model/Animal';
import type { LocalStats, RunStats } from './model/RunStats';
import { AdManager } from './managers/AdManager';
import { AudioManager } from './managers/AudioManager';
import { CharacterGenerator } from './managers/CharacterGenerator';
import { CloudService } from './managers/CloudService';
import { DifficultyController } from './managers/DifficultyController';
import { QueueManager } from './managers/QueueManager';
import { RankService } from './managers/RankService';
import { StorageManager } from './managers/StorageManager';
import { Animations } from './ui/Animations';
import { CanvasRenderer } from './ui/CanvasRenderer';
import { InputController } from './ui/InputController';
import { PopupManager } from './ui/PopupManager';
import { debugSelfTestGameConfig } from './core/GameConfig';
import { debugSelfTestGameLoop } from './core/GameLoop';
import { debugSelfTestStateMachine } from './core/StateMachine';
import { debugSelfTestAnimal } from './model/Animal';
import { debugSelfTestQueue } from './model/Queue';
import { debugSelfTestRunStats } from './model/RunStats';
import { debugSelfTestRuleEngine } from './rules/RuleEngine';
import { debugSelfTestCharacterGenerator } from './managers/CharacterGenerator';
import { debugSelfTestCloudService } from './managers/CloudService';
import { debugSelfTestDifficultyController } from './managers/DifficultyController';
import { debugSelfTestQueueManager } from './managers/QueueManager';
import { debugSelfTestStorageManager } from './managers/StorageManager';
import { debugSelfTestAdManager } from './managers/AdManager';
import { debugSelfTestAudioManager } from './managers/AudioManager';
import { debugSelfTestRankService } from './managers/RankService';
import { debugSelfTestAnimations } from './ui/Animations';
import { debugSelfTestCanvasRenderer } from './ui/CanvasRenderer';
import { debugSelfTestHudView } from './ui/HudView';
import { debugSelfTestPopupManager } from './ui/PopupManager';
import { debugSelfTestInputController } from './ui/InputController';

class QueueAnimalsGame {
  private canvas: any;
  private stateMachine = new StateMachine();
  private queueManager = new QueueManager(GameConfig.gameplay.queueMaxSize);
  private difficultyController = new DifficultyController();
  private generator = new CharacterGenerator();
  private storage = new StorageManager();
  private cloudService = new CloudService(GameConfig.env.cloudEnvId);
  private rankService = new RankService(this.cloudService);
  private adManager = new AdManager();
  private audioManager = new AudioManager();
  private popupManager = new PopupManager();
  private animations = new Animations();

  private renderer: CanvasRenderer;
  private inputController = new InputController();
  private loop: GameLoop;

  private hand: Animal[] = [];
  private selectedAnimalId: string | null = null;
  private placedCount = 0;
  private localStats: LocalStats = {
    bestPlaced: 0,
    totalPlays: 0,
    totalWins: 0,
    recentResults: []
  };
  private revivedUsed = false;
  private lastResultPopup: 'failed' | 'success' = 'failed';

  constructor() {
    this.canvas = wx.createCanvas();
    this.canvas.width = GameConfig.canvas.width;
    this.canvas.height = GameConfig.canvas.height;
    this.renderer = new CanvasRenderer(this.canvas, this.popupManager);
    this.loop = new GameLoop((dt) => this.update(dt), () => this.render());
  }

  public async bootstrap(): Promise<void> {
    this.runSelfTests();
    this.bindStateChanges();
    this.bindInput();

    this.localStats = this.storage.loadLocalStats();
    this.difficultyController.loadFromLocalStats(this.localStats);

    await this.cloudService.initCloud();
    await this.cloudService.getOpenId();
    const dailySeed = await this.cloudService.getDailySeed();
    this.generator.setSeed(dailySeed.seed);

    this.adManager.loadRewarded(GameConfig.env.rewardedAdUnitId);

    this.stateMachine.go('READY');
    this.startRun();
    this.loop.start();
  }

  private bindStateChanges(): void {
    this.stateMachine.onChange((next: GameState) => {
      const enableInput = next !== 'PAUSE';
      this.inputController.setEnabled(enableInput);
    });
  }

  private bindInput(): void {
    this.inputController.init(this.canvas.width, this.canvas.height);
    this.inputController.onTap(async (x, y) => {
      const popupType = this.popupManager.getType();
      if (popupType !== 'none') {
        await this.handlePopupTap(x, y);
        return;
      }

      if (this.renderer.isShuffleButton(x, y)) {
        const rewarded = await this.adManager.showReward('shuffle');
        if (rewarded) {
          this.shuffleHand();
          this.animations.showToast('已打乱待分配~');
        }
        return;
      }

      const cardId = this.renderer.hitCard(x, y);
      if (cardId) {
        this.selectedAnimalId = cardId;
        this.audioManager.playClick();
        return;
      }

      const queueId = this.renderer.hitQueue(x, y);
      if (queueId && this.selectedAnimalId) {
        this.tryPlace(queueId, this.selectedAnimalId);
      }
    });
  }

  private tryPlace(queueId: string, animalId: string): void {
    if (!['PLAYING', 'ALMOST_FAIL'].includes(this.stateMachine.getState())) {
      return;
    }
    const idx = this.hand.findIndex((a) => a.id === animalId);
    if (idx < 0) {
      return;
    }

    const animal = this.hand[idx];
    const result = this.queueManager.tryPlace(animal, queueId);
    if (result.ok) {
      this.audioManager.playSuccess();
      this.animations.setQueueFlash(queueId);
      this.hand.splice(idx, 1);
      this.selectedAnimalId = null;
      this.placedCount += 1;
      this.difficultyController.updateRunSnapshot(this.placedCount);
      this.applyComboElimination(queueId);
      this.refillHand();
      this.checkRunStateAfterPlacement();
      return;
    }

    this.audioManager.playFail();
    this.animations.setQueueShake(queueId);
    this.animations.setCardShake(animalId);
    this.animations.showToast(result.reason || '不符合规则');
  }

  private checkRunStateAfterPlacement(): void {
    if (this.placedCount >= GameConfig.gameplay.targetPlaced) {
      this.onSuccess();
      return;
    }

    const danger = this.queueManager.getDangerLevel();
    if (danger === 2) {
      this.onFail();
      return;
    }

    if (danger === 1 && this.stateMachine.getState() === 'PLAYING') {
      this.stateMachine.go('ALMOST_FAIL');
      this.animations.showToast('队伍快满啦！');
    } else if (danger === 0 && this.stateMachine.getState() === 'ALMOST_FAIL') {
      this.stateMachine.go('PLAYING');
    }
  }

  private async handlePopupTap(x: number, y: number): Promise<void> {
    const action = this.renderer.hitPopupButton(x, y);
    if (!action) {
      return;
    }

    if (action === 'restart') {
      this.popupManager.hide();
      this.startRun();
      return;
    }

    if (action === 'rank') {
      const rank = await this.rankService.getTop10();
      const lines = rank.map((item, i) => `${i + 1}. ${item.name} 进度:${item.bestPlaced} 胜场:${item.winCount}`);
      this.popupManager.setRankLines(lines.length ? lines : ['暂无数据']);
      this.popupManager.show('rank');
      return;
    }

    if (action === 'closeRank') {
      this.popupManager.show(this.lastResultPopup);
      return;
    }

    if (action === 'revive') {
      await this.tryRevive();
      return;
    }

    if (action === 'expand') {
      await this.tryExpand();
    }
  }

  private async tryRevive(): Promise<void> {
    if (this.revivedUsed) {
      this.animations.showToast('本局已复活过啦');
      return;
    }
    const rewarded = await this.adManager.showReward('revive');
    if (!rewarded) {
      this.animations.showToast('广告未完整观看');
      return;
    }

    const fullest = [...this.queueManager.getQueues()].sort((a, b) => b.animals.length - a.animals.length)[0];
    if (!fullest || fullest.animals.length === 0) {
      this.animations.showToast('当前无法复活');
      return;
    }

    this.queueManager.popLastAnimal(fullest.id);
    this.revivedUsed = true;
    this.popupManager.hide();
    this.stateMachine.go('PLAYING');
    this.animations.showToast('复活成功，继续冲刺！');
  }

  private async tryExpand(): Promise<void> {
    const rewarded = await this.adManager.showReward('expand');
    if (!rewarded) {
      this.animations.showToast('广告未完整观看');
      return;
    }

    const fullest = [...this.queueManager.getQueues()].sort((a, b) => b.animals.length - a.animals.length)[0];
    if (!fullest) {
      return;
    }
    this.queueManager.setQueueMaxSize(fullest.id, fullest.maxSize + 1);
    this.popupManager.hide();
    this.stateMachine.go('PLAYING');
    this.animations.showToast(`${fullest.title} 容量+1`);
  }

  private startRun(): void {
    this.queueManager.reset(GameConfig.gameplay.queueMaxSize);
    this.hand = [];
    this.selectedAnimalId = null;
    this.placedCount = 0;
    this.revivedUsed = false;
    this.popupManager.hide();
    this.stateMachine.go('READY');
    this.stateMachine.go('PLAYING');
    this.refillHand();
  }

  private refillHand(): void {
    const need = GameConfig.gameplay.handSize - this.hand.length;
    if (need <= 0) {
      return;
    }
    const diff = this.difficultyController.getOutput();
    const batch = this.generator.generateBatch(need, diff, this.queueManager.getQueues());
    this.hand.push(...batch);
  }

  private applyComboElimination(queueId: string): void {
    let chain = 0;
    let totalRemoved = 0;
    let lastColor = '';
    let lastIcon = '';

    while (true) {
      const combo = this.queueManager.consumeTailPatternStreak(queueId, 3);
      if (!combo) {
        break;
      }
      chain += 1;
      totalRemoved += combo.removed;
      lastColor = combo.color;
      lastIcon = combo.icon;
    }

    if (totalRemoved <= 0) {
      return;
    }

    const queue = this.queueManager.getQueues().find((q) => q.id === queueId);
    const queueTitle = queue?.title || queueId;
    this.animations.setQueueFlash(queueId);
    this.animations.showToast(
      `${queueTitle} ${this.colorToZh(lastColor)}${this.iconToZh(lastIcon)}连消-${totalRemoved} (x${chain})`
    );
  }

  private onFail(): void {
    if (this.stateMachine.getState() === 'FAILED') {
      return;
    }
    this.stateMachine.go('FAILED');
    this.lastResultPopup = 'failed';
    this.popupManager.show('failed');
    this.onRunEnd(false);
  }

  private onSuccess(): void {
    if (this.stateMachine.getState() === 'SUCCESS') {
      return;
    }
    this.stateMachine.go('SUCCESS');
    this.lastResultPopup = 'success';
    this.popupManager.show('success');
    this.onRunEnd(true);
  }

  private onRunEnd(win: boolean): void {
    this.difficultyController.onRunEnd(win, this.placedCount);

    this.localStats.bestPlaced = Math.max(this.localStats.bestPlaced, this.placedCount);
    this.localStats.totalPlays += 1;
    this.localStats.totalWins += win ? 1 : 0;
    this.localStats.recentResults.push(win);
    this.localStats.recentResults = this.localStats.recentResults.slice(-GameConfig.difficulty.recentWindowSize);
    this.storage.saveLocalStats(this.localStats);

    const runStats: RunStats = {
      dateKey: this.getDateKey(),
      placedCount: this.placedCount,
      win,
      playCount: 1,
      winCount: win ? 1 : 0
    };
    void this.cloudService.submitScore(runStats);
  }

  private update(_dt: number): void {
    // 当前版本主要由输入驱动，不需要复杂物理更新。
  }

  private render(): void {
    const danger = this.queueManager.getDangerLevel();
    this.renderer.render({
      queues: this.queueManager.getQueues(),
      hand: this.hand,
      selectedAnimalId: this.selectedAnimalId,
      effects: this.animations.getEffects(),
      hud: {
        state: this.stateMachine.getState(),
        placedCount: this.placedCount,
        targetPlaced: GameConfig.gameplay.targetPlaced,
        bestPlaced: this.localStats.bestPlaced,
        dangerLevel: danger
      }
    });
  }

  private shuffleHand(): void {
    const diff = this.difficultyController.getOutput();
    this.hand = this.generator.generateBatch(GameConfig.gameplay.handSize, diff, this.queueManager.getQueues());
    this.selectedAnimalId = null;
  }

  private colorToZh(color: string): string {
    if (color === 'red') return '红';
    if (color === 'blue') return '蓝';
    if (color === 'yellow') return '黄';
    return '绿';
  }

  private iconToZh(icon: string): string {
    if (icon === 'star') return '星';
    if (icon === 'moon') return '月';
    if (icon === 'heart') return '心';
    return '草';
  }

  private getDateKey(): string {
    const d = new Date();
    const mm = `${d.getMonth() + 1}`.padStart(2, '0');
    const dd = `${d.getDate()}`.padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  private runSelfTests(): void {
    debugSelfTestGameConfig();
    debugSelfTestStateMachine();
    debugSelfTestGameLoop();
    debugSelfTestAnimal();
    debugSelfTestQueue();
    debugSelfTestRunStats();
    debugSelfTestRuleEngine();
    debugSelfTestQueueManager();
    debugSelfTestCharacterGenerator();
    debugSelfTestDifficultyController();
    debugSelfTestStorageManager();
    debugSelfTestCloudService();
    debugSelfTestRankService();
    debugSelfTestAdManager();
    debugSelfTestAudioManager();
    debugSelfTestAnimations();
    debugSelfTestHudView();
    debugSelfTestPopupManager();
    debugSelfTestCanvasRenderer();
    debugSelfTestInputController();
  }
}

void new QueueAnimalsGame().bootstrap();
