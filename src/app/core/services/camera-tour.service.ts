import { Injectable, inject } from '@angular/core';
import gsap from 'gsap';
import * as THREE from 'three';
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

// --- Boot door-entry choreography -------------------------------------
/** Eye height while standing outside the door. */
const INTRO_START_HEIGHT = 2.9;
/** Distance from the doorway the camera starts at. */
const INTRO_STANDOFF = 5;
/** Closest the camera dollies toward the door before walking in. */
const INTRO_DOORBELL_GAP = 2.2;
/** Total intro length (approach + walk-through) before doors close. */
const INTRO_TOTAL_SECONDS = 3.5;

const GREEN_EMISSIVE = new THREE.Color(0x00ff9c);
const RED_EMISSIVE = new THREE.Color(0xff3344);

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
  // Boot intro (door entry establishing shot)
  // ---------------------------------------------------------------------

  /**
   * Cinematic entry played once as the boot screen hands off to the 3D room.
   * The camera starts outside the entry doorway: the status lamp flips
   * red→green, the panels slide open, the camera glides through the doorway
   * into the home pose — and the doors slide shut again behind it.
   */
  playIntro(onDone?: () => void): boolean {
    if (!this.engine.isReady) return false;
    this.stopAll();

    const camera = this.engine.cameraInstance;
    const controls = this.engine.controlsInstance;
    controls.enabled = false;

    // Home pose the intro must land on (responsive), then teleport outside.
    const home = camera.position.clone();
    camera.position.set(0, INTRO_START_HEIGHT, this.engine.doorZ + INTRO_STANDOFF);
    controls.target.set(...HOME_TARGET_POSITION);

    const panels = this.engine.doorPanels;
    const lamp = this.engine.doorLampMat;

    const timeline = gsap.timeline({
      onComplete: () => {
        this.activeTimeline = null;
      },
    });

    // Phase A — approach + access granted: lamp flips green, panels part.
    timeline.to(
      camera.position,
      { z: this.engine.doorZ + INTRO_DOORBELL_GAP, duration: 1.25, ease: 'power2.out' },
      0,
    );
    if (lamp) {
      timeline.to(
        lamp.emissive,
        { r: GREEN_EMISSIVE.r, g: GREEN_EMISSIVE.g, b: GREEN_EMISSIVE.b, duration: 0.35 },
        0.12,
      );
    }
    panels.forEach((panel) => {
      timeline.to(
        panel.position,
        { x: panel.userData['openX'] as number, duration: 1.25, ease: 'power3.inOut' },
        0.18,
      );
    });

    // Phase B — walk through the doorway into the room (lands on home pose).
    timeline.to(
      camera.position,
      { x: home.x, y: home.y, z: home.z, duration: 2.45, ease: 'power3.inOut' },
      1.05,
    );

    // Phase C — session secured: doors slide shut behind the camera.
    panels.forEach((panel) => {
      timeline.to(
        panel.position,
        { x: panel.userData['closedX'] as number, duration: 0.9, ease: 'power2.inOut' },
        3.35,
      );
    });
    if (lamp) {
      timeline.to(
        lamp.emissive,
        { r: RED_EMISSIVE.r, g: RED_EMISSIVE.g, b: RED_EMISSIVE.b, duration: 0.45 },
        3.9,
      );
    }

    // Keep controls' internal state coherent while the camera is driven, and
    // hand orbit back the moment the walk-through ends (doors close on their
    // own afterwards — they are behind the camera and purely decorative).
    timeline.to(
      {},
      {
        duration: INTRO_TOTAL_SECONDS,
        onUpdate: () => controls.update(),
        onComplete: () => {
          controls.enabled = true;
          onDone?.();
        },
      },
      0,
    );

    this.activeTimeline = timeline;
    return true;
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
