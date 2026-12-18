import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { CHARACTER_MESH_NAME } from '../../core/config/screens.config';
import { AudioService } from '../../core/services/audio.service';
import { CameraTourService } from '../../core/services/camera-tour.service';
import { SCREEN_MESH_PREFIX, ThreeEngineService } from '../../core/services/three-engine.service';
import { UiStateService } from '../../core/services/ui-state.service';

/**
 * Full-screen 3D canvas host.
 */
@Component({
  selector: 'app-command-center',
  templateUrl: './command-center.component.html',
  styleUrl: './command-center.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandCenterComponent {
  private readonly engine = inject(ThreeEngineService);
  private readonly tour = inject(CameraTourService);
  private readonly ui = inject(UiStateService);
  private readonly audio = inject(AudioService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('sceneCanvas');

  private removeListeners: (() => void) | null = null;
  private lastHoveredName: string | null = null;

  constructor() {
    effect(() => {
      this.engine.setTheme(this.ui.isDarkTheme());
    });

    effect(() => {
      this.engine.setPortfolioState(this.ui.portfolioMode(), this.ui.currentLang());
    });

    afterNextRender(() => {
      const canvas = this.canvasRef().nativeElement;

      this.engine.init(
        canvas,
        this.ui.portfolioMode(),
        this.ui.currentLang(),
        this.ui.isDarkTheme(),
      );
      this.zone.runOutsideAngular(() => this.bindEvents(canvas));

      this.destroyRef.onDestroy(() => {
        this.removeListeners?.();
        this.tour.stopAll();
      });
    });
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    let downX = 0;
    let downY = 0;

    const onPointerDown = (event: PointerEvent): void => {
      downX = event.clientX;
      downY = event.clientY;
    };

    const onPointerMove = (event: PointerEvent): void => {
      if (!this.engine.isReady || this.ui.isCameraMoving()) return;

      const mesh = this.engine.pickScreen(event.clientX, event.clientY);
      this.engine.setHovered(mesh);
      canvas.style.cursor = mesh ? 'pointer' : 'grab';

      const nextName = mesh?.name ?? null;
      if (nextName !== this.lastHoveredName) {
        this.lastHoveredName = nextName;
        if (nextName) {
          this.audio.playHover();
        }
        const panel = nextName ? this.ui.findPanelByMeshName(nextName) : null;
        this.zone.run(() => this.ui.hoveredPanel.set(panel));
      }
    };

    const onClick = (event: MouseEvent): void => {
      if (!this.engine.isReady || this.ui.isCameraMoving() || this.ui.isTouring()) return;

      const dist = Math.hypot(event.clientX - downX, event.clientY - downY);
      if (dist > 6) return;

      const mesh = this.engine.pickScreen(event.clientX, event.clientY);
      if (!mesh || (!mesh.name.startsWith(SCREEN_MESH_PREFIX) && mesh.name !== CHARACTER_MESH_NAME)) {
        return;
      }

      const panel = this.ui.findPanelByMeshName(mesh.name);
      const station = this.ui.findScreenByMeshName(mesh.name);
      if (!panel || !station) return;

      this.engine.setHovered(null);
      this.lastHoveredName = null;
      canvas.style.cursor = 'default';

      this.audio.playClick();
      this.audio.playTransition();

      this.zone.run(() => {
        this.ui.hoveredPanel.set(null);
        this.ui.isCameraMoving.set(true);
      });

      // Fly directly to the clicked curved panel's pose, then open its portfolio station modal
      const targetPose = {
        ...station,
        cameraPosition: panel.cameraPosition,
        targetPosition: panel.targetPosition,
      };
      this.tour.flyToScreen(targetPose, () => {
        this.zone.run(() => {
          this.ui.isCameraMoving.set(false);
          this.ui.activeScreen.set(station);
        });
      });
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (event.key === 'Escape') {
        this.zone.run(() => {
          if (this.ui.isTouring() || this.ui.activeScreen()) {
            this.tour.stopAll();
            this.ui.isTouring.set(false);
            this.ui.activeScreen.set(null);
            this.ui.isCameraMoving.set(false);
            this.tour.resetView();
            this.audio.playTransition();
          }
        });
        return;
      }

      if (event.key.toLowerCase() === 'm') {
        this.zone.run(() => {
          const next = this.ui.portfolioMode() === 'SE' ? 'PENTEST' : 'SE';
          this.ui.portfolioMode.set(next);
          this.audio.playModeSwitch(next);
        });
        return;
      }

      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < this.ui.screens.length && !this.ui.isCameraMoving()) {
        const target = this.ui.screens[idx];
        this.zone.run(() => {
          if (this.ui.isTouring()) {
            this.tour.stopAll();
            this.ui.isTouring.set(false);
          }
          this.ui.activeScreen.set(null);
          this.ui.isCameraMoving.set(true);
          this.audio.playTransition();
          this.tour.flyToScreen(target, (arrived) => {
            this.zone.run(() => {
              this.ui.isCameraMoving.set(false);
              this.ui.activeScreen.set(arrived);
            });
          });
        });
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);

    this.removeListeners = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }
}
