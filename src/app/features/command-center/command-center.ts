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
import { CHARACTER_MESH_NAME, type ScreenConfig } from '../../core/config/screens.config';
import { AudioService } from '../../core/services/audio';
import { CameraTourService } from '../../core/services/camera-tour';
import { SCREEN_MESH_PREFIX, ThreeEngineService } from '../../core/services/three-engine';
import { UiStateService } from '../../core/services/ui-state';

/** Tilt in degrees that maps to a full (-1..1) parallax sway. */
const DEVICE_TILT_RANGE_DEGREES = 28;

@Component({
  selector: 'app-command-center',
  templateUrl: './command-center.html',
  styleUrl: './command-center.css',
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
  private handledFocusNonce = -1;
  private handledTourNonce = -1;
  private handledResetNonce = -1;
  private introPlayed = false;
  constructor() {
    effect(() => {
      this.engine.setTheme(this.ui.isDarkTheme());
    });
    effect(() => {
      this.engine.setPortfolioState(this.ui.portfolioMode(), this.ui.currentLang());
    });
    effect(() => {
      const req = this.ui.focusRequest();
      if (!req || req.nonce === this.handledFocusNonce) return;
      this.handledFocusNonce = req.nonce;
      if (!this.engine.isReady) return;
      this.flyToStation(req.screen);
    });
    effect(() => {
      const req = this.ui.tourToggleRequest();
      if (!req || req.nonce === this.handledTourNonce) return;
      this.handledTourNonce = req.nonce;
      if (!this.engine.isReady) return;
      if (req.start) {
        this.tour.startTour(this.ui.screens, {
          onScreenArrive: (screen) => {
            this.audio.playTransition();
            this.ui.activeScreen.set(screen);
          },
          onTourEnd: () => {
            this.ui.isTouring.set(false);
            this.ui.activeScreen.set(null);
          },
        });
      } else {
        this.cancelOverlay();
      }
    });
    effect(() => {
      const nonce = this.ui.resetRequestNonce();
      if (nonce === 0 || nonce === this.handledResetNonce) return;
      this.handledResetNonce = nonce;
      if (this.engine.isReady) this.tour.resetView();
    });
    effect(() => {
      if (!this.ui.sceneRevealed()) return;
      this.tryPlayIntro();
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
      if (this.ui.sceneRevealed()) this.tryPlayIntro();
      this.destroyRef.onDestroy(() => {
        this.removeListeners?.();
        this.tour.stopAll();
      });
    });
  }
  private tryPlayIntro(): void {
    if (this.introPlayed || !this.engine.isReady) return;
    this.introPlayed = true;
    this.ui.isCameraMoving.set(true);
    const started = this.tour.playIntro(() => {
      this.zone.run(() => this.ui.isCameraMoving.set(false));
    });
    if (!started) this.introPlayed = false;
  }
  private cancelOverlay(): void {
    this.tour.stopAll();
    this.ui.isTouring.set(false);
    this.ui.activeScreen.set(null);
    this.ui.isCameraMoving.set(false);
    this.tour.resetView();
  }
  private flyToStation(screen: ScreenConfig): void {
    if (this.ui.isTouring()) {
      this.tour.stopAll();
      this.ui.isTouring.set(false);
    }
    this.ui.activeScreen.set(null);
    this.ui.isCameraMoving.set(true);
    this.tour.flyToScreen(screen, (arrived) => {
      this.zone.run(() => {
        this.ui.isCameraMoving.set(false);
        this.ui.activeScreen.set(arrived);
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
      if (this.engine.isReady) this.engine.setPointerParallax(event.clientX, event.clientY);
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
      if (
        !mesh ||
        (!mesh.name.startsWith(SCREEN_MESH_PREFIX) && mesh.name !== CHARACTER_MESH_NAME)
      ) {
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
            this.cancelOverlay();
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
        if (!target) return;
        this.zone.run(() => {
          this.audio.playTransition();
          this.flyToStation(target);
        });
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
    const removeDeviceParallax = this.bindDeviceParallax();
    this.removeListeners = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
      removeDeviceParallax?.();
    };
  }

  /**
   * Mobile tilt parallax: feeds the same parallax target as the cursor, but
   * from `deviceorientation` events. iOS additionally needs a one-time
   * permission grant from a user gesture, so the request is hung off the
   * first touch anywhere on the page (HUD taps count too). The engine still
   * gates the actual sway (dragging, camera animations, reduced motion).
   */
  private bindDeviceParallax(): (() => void) | null {
    if (typeof window === 'undefined') return null;
    // Touch detection that survives iOS "Request Desktop Website" mode, where
    // pointer: coarse no longer matches even though the sensor is present.
    const isTouch =
      (navigator.maxTouchPoints ?? 0) > 0 ||
      'ontouchstart' in window ||
      window.matchMedia('(pointer: coarse)').matches;
    if (!isTouch) return null;

    const orientationCtor = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        })
      | undefined;
    if (!orientationCtor) return null;

    const onOrientation = (event: DeviceOrientationEvent): void => {
      const gamma = event.gamma ?? 0;
      const beta = event.beta ?? 0;
      // Neutral pose differs per screen orientation (portrait upright beta ~= 90,
      // landscape ~= 0), so remap gamma/beta to screen axes first.
      const angle =
        window.screen.orientation?.angle ??
        (window as unknown as { orientation?: number }).orientation ??
        0;
      let tiltX = 0;
      let tiltY = 0;
      if (angle === 90) {
        tiltX = beta;
        tiltY = gamma;
      } else if (angle === 270 || angle === -90) {
        tiltX = -beta;
        tiltY = -gamma;
      } else if (angle === 180) {
        tiltX = -gamma;
        tiltY = -(beta + 90);
      } else {
        tiltX = gamma;
        tiltY = 90 - beta;
      }
      this.engine.setDeviceParallax(
        tiltX / DEVICE_TILT_RANGE_DEGREES,
        tiltY / DEVICE_TILT_RANGE_DEGREES,
      );
    };

    const attach = (): void => window.addEventListener('deviceorientation', onOrientation);

    if (typeof orientationCtor.requestPermission === 'function') {
      const request = (): void => {
        removeGesture?.();
        removeGesture = null;
        orientationCtor.requestPermission!()
          .then((state) => {
            if (state === 'granted') {
              attach();
            } else {
              console.warn('Device tilt parallax: motion access denied by the user.');
            }
          })
          .catch(() => console.warn('Device tilt parallax: motion access request failed.'));
      };
      // First touch anywhere — the HUD and the canvas both count as gestures.
      window.addEventListener('touchend', request, { once: true });
      let removeGesture: (() => void) | null = () =>
        window.removeEventListener('touchend', request);
      return () => {
        removeGesture?.();
        window.removeEventListener('deviceorientation', onOrientation);
      };
    }

    attach();
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }
}
