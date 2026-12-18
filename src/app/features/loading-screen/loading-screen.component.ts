import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AudioService } from '../../core/services/audio.service';
import { UiStateService } from '../../core/services/ui-state.service';

const BOOT_LINES: string[] = [
  '[ OK ] initializing secure shell ....... root@arisyi-3d',
  '[ OK ] mounting /dev/workstations ...... 6 interactive monitors',
  '[ OK ] loading 3D command center ....... holo-core + curved wall',
  '[ OK ] syncing dual-mode profiles ...... SE // OFFENSIVE SECURITY',
  '[ OK ] hydrating credentials ........... eJPT / CJWPT / Web-RTA',
  '[ OK ] calibrating camera rig .......... fov 52 / orbit unlocked',
  '>> access granted. welcome to Imam Al Arisyi 3D space.',
];

const GLYPHS = '01<>#$%&@!?/\\|[]アイウエオカキクケコサシスセソ';
const TARGET_NAME = 'IMAM AL ARISYI';
const TARGET_ROLE = 'BACKEND & PLATFORM ENGINEER // PENTESTER';

interface RainColumn {
  left: number;
  duration: number;
  delay: number;
  chars: string;
  fontSize: number;
  dim: boolean;
}

@Component({
  selector: 'app-loading-screen',
  templateUrl: './loading-screen.component.html',
  styleUrl: './loading-screen.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingScreenComponent {
  protected readonly progress = signal(0);
  protected readonly bootLines = signal<string[]>([]);
  protected readonly displayName = signal('');
  protected readonly displayRole = signal('');
  protected readonly accessGranted = signal(false);
  protected readonly fading = signal(false);
  protected readonly visible = signal(true);
  protected readonly rainColumns = signal<RainColumn[]>([]);

  protected readonly bar = computed(() => {
    const filled = Math.floor(this.progress() / 5);
    return '█'.repeat(filled) + '▓' + '░'.repeat(20 - filled);
  });

  private readonly timers: ReturnType<typeof setTimeout>[] = [];
  private readonly intervals: ReturnType<typeof setInterval>[] = [];
  private readonly audio = inject(AudioService);
  private readonly ui = inject(UiStateService);
  private finished = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.clearTimers());

    this.buildRain();
    this.runBootSequence();
  }

  skip(): void {
    this.finish();
  }

  private runBootSequence(): void {
    BOOT_LINES.forEach((line, i) => {
      this.timers.push(
        setTimeout(() => this.bootLines.update((lines) => [...lines, line]), 180 + i * 240),
      );
    });

    this.intervals.push(
      setInterval(() => {
        const next = this.progress() + 2;
        this.progress.set(Math.min(next, 100));
        if (next >= 100) {
          this.clearIntervals();
          this.revealIdentity();
        }
      }, 36),
    );
  }

  private revealIdentity(): void {
    this.scramble(
      TARGET_NAME,
      36,
      (val) => this.displayName.set(val),
      () => {
        this.scramble(
          TARGET_ROLE,
          24,
          (val) => this.displayRole.set(val),
          () => {
            this.timers.push(setTimeout(() => this.finish(), 380));
          },
        );
      },
    );
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.clearIntervals();
    this.progress.set(100);
    this.displayName.set(TARGET_NAME);
    this.displayRole.set(TARGET_ROLE);
    this.accessGranted.set(true);

    // Entering the main page: hand audio over to the AudioService. A skip
    // click doubles as the user gesture browsers require for playback.
    this.ui.isMuted.set(false);
    this.audio.requestAutostart();

    // Start the camera establishing shot + HUD entry while the CRT shutdown
    // animation clears the boot screen — the reveal feels continuous.
    this.timers.push(
      setTimeout(() => {
        this.ui.sceneRevealed.set(true);
        this.fading.set(true);
      }, 420),
    );
    this.timers.push(setTimeout(() => this.visible.set(false), 1150));
  }

  private scramble(
    target: string,
    tickMs: number,
    onTick: (value: string) => void,
    onDone: () => void,
  ): void {
    let revealed = 0;
    let tick = 0;

    const scrambleInterval = setInterval(() => {
      tick++;
      if (tick % 2 === 0) revealed++;

      let out = '';
      for (let i = 0; i < target.length; i++) {
        out +=
          i < revealed || target[i] === ' '
            ? target[i]
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }

      onTick(out);

      if (revealed >= target.length) {
        clearInterval(scrambleInterval);
        onTick(target);
        onDone();
      }
    }, tickMs);
    this.intervals.push(scrambleInterval);
  }

  private buildRain(): void {
    const columns: RainColumn[] = [];
    const count = 30;
    const charset = '01アイウエオカキクケコ<>/#$%';

    for (let i = 0; i < count; i++) {
      const length = 8 + Math.floor(Math.random() * 12);
      let chars = '';
      for (let c = 0; c < length; c++) {
        chars += charset[Math.floor(Math.random() * charset.length)] + '\n';
      }
      columns.push({
        left: Math.random() * 100,
        duration: 2.5 + Math.random() * 4,
        delay: Math.random() * 3,
        chars,
        fontSize: 10 + Math.random() * 6,
        dim: Math.random() > 0.6,
      });
    }
    this.rainColumns.set(columns);
  }

  private clearIntervals(): void {
    this.intervals.forEach(clearInterval);
    this.intervals.length = 0;
  }

  private clearTimers(): void {
    this.clearIntervals();
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
  }
}
