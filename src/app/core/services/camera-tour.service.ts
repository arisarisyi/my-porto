import { Injectable, inject } from '@angular/core';
import gsap from 'gsap';
import {
  HOME_TARGET_POSITION,
  ScreenConfig,
  getResponsiveHomeCameraPosition,
} from '../config/screens.config';
import { ThreeEngineService } from './three-engine.service';

export interface TourCallbacks {
  /** Fired every time the camera finishes arriving at a screen. */
  onScreenArrive?: (screen: ScreenConfig, index: number) => void;
  /** Fired after the last screen (or when the tour is stopped early). */
  onTourEnd?: () => void;
}

/** Seconds the camera holds on each screen before continuing the tour. */
const TOUR_DWELL_SECONDS = 4;
const FLY_DURATION_SECONDS = 1.6;

/**
 * GSAP-driven camera choreography.
 *
 * Every public method animates two targets at once — `camera.position` and
 * `controls.target` — inside a single timeline so they stay perfectly in sync.
 * Controls are disabled during flight and re-enabled afterwards; any in-flight
 * animation is killed before a new one starts, so user clicks during a fly
 * can never fight the tween.
 */
@Injectable({ providedIn: 'root' })
export class CameraTourService {
  private readonly engine = inject(ThreeEngineService);

  private activeTimeline: gsap.core.Timeline | null = null;
  private dwellCall: gsap.core.Tween | null = null;
  private tourStopped = false;

  // ---------------------------------------------------------------------
  // Single-screen zoom
  // ---------------------------------------------------------------------

  /** Flies the camera in front of a screen, then runs `onArrived`. */
  flyToScreen(screen: ScreenConfig, onArrived?: (screen: ScreenConfig) => void): void {
    this.stopAll();
    const moved = this.buildFlyTimeline(
      screen.cameraPosition,
      screen.targetPosition,
      () => onArrived?.(screen),
    );
    if (moved) moved.play();
  }

  /** Smoothly returns the camera to the responsive home pose. */
  resetView(onDone?: () => void): void {
    this.stopAll();
    const aspect =
      typeof window !== 'undefined' ? window.innerWidth / Math.max(1, window.innerHeight) : 16 / 9;
    const homePos = getResponsiveHomeCameraPosition(aspect);
    const moved = this.buildFlyTimeline(homePos, HOME_TARGET_POSITION, onDone);
    if (moved) moved.play();
  }

  // ---------------------------------------------------------------------
  // Automated tour
  // ---------------------------------------------------------------------

  /**
   * Visits every screen in config order, dwelling on each one.
   * `stopAll()` (called by EXIT) interrupts it from anywhere.
   */
  startTour(screens: ScreenConfig[], callbacks: TourCallbacks = {}): void {
    this.stopAll();
    this.tourStopped = false;

    const step = (index: number): void => {
      if (this.tourStopped) return;

      if (index >= screens.length) {
        this.resetView(() => callbacks.onTourEnd?.());
        return;
      }

      const screen = screens[index];
      const timeline = this.buildFlyTimeline(screen.cameraPosition, screen.targetPosition, () => {
        if (this.tourStopped) return;
        callbacks.onScreenArrive?.(screen, index);
        this.dwellCall = gsap.delayedCall(TOUR_DWELL_SECONDS, () => step(index + 1));
      });
      timeline?.play();
    };

    step(0);
  }

  // ---------------------------------------------------------------------
  // Interruption / cleanup
  // ---------------------------------------------------------------------

  /** Kills every tween and re-enables manual orbit. Safe to call repeatedly. */
  stopAll(): void {
    this.tourStopped = true;
    this.dwellCall?.kill();
    this.dwellCall = null;
    this.activeTimeline?.kill();
    this.activeTimeline = null;

    if (this.engine.isReady) {
      this.engine.controlsInstance.enabled = true;
    }
  }

  // ---------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------

  /**
   * Builds (but does not start) a timeline that eases the camera pose.
   * Returns null when the engine is not initialized yet.
   */
  private buildFlyTimeline(
    cameraPos: readonly [number, number, number],
    targetPos: readonly [number, number, number],
    onComplete?: () => void,
  ): gsap.core.Timeline | null {
    if (!this.engine.isReady) return null;

    const camera = this.engine.cameraInstance;
    const controls = this.engine.controlsInstance;

    // Freeze manual orbit while GSAP drives the camera.
    controls.enabled = false;

    const timeline = gsap.timeline({
      onComplete: () => {
        this.activeTimeline = null;
        controls.enabled = true;
        onComplete?.();
      },
    });

    timeline.to(
      camera.position,
      { x: cameraPos[0], y: cameraPos[1], z: cameraPos[2], duration: FLY_DURATION_SECONDS, ease: 'power2.inOut' },
      0,
    );
    timeline.to(
      controls.target,
      { x: targetPos[0], y: targetPos[1], z: targetPos[2], duration: FLY_DURATION_SECONDS, ease: 'power2.inOut' },
      0,
    );
    // Keep the controls' internal state coherent with the animated target.
    timeline.to({}, { duration: FLY_DURATION_SECONDS, onUpdate: () => controls.update() }, 0);

    this.activeTimeline = timeline;
    return timeline;
  }
}
