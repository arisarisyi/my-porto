import { Injectable, inject } from '@angular/core';
import gsap from 'gsap';
import * as THREE from 'three';
import {
  HOME_TARGET_POSITION,
  ScreenConfig,
  getResponsiveHomeCameraPosition,
} from '../config/screens.config';
import { ThreeEngineService } from './three-engine';
export interface TourCallbacks {
  onScreenArrive?: (screen: ScreenConfig, index: number) => void;
  onTourEnd?: () => void;
}
const TOUR_DWELL_SECONDS = 4;
const FLY_DURATION_SECONDS = 1.6;
const INTRO_START_HEIGHT = 2.9;
const INTRO_STANDOFF = 5;
const INTRO_DOORBELL_GAP = 2.2;
const INTRO_APPROACH_SECONDS = 1.25;
const INTRO_DOOR_OPEN_SECONDS = 1.25;
const INTRO_LAMP_FLIP_SECONDS = 0.35;
const INTRO_WALK_SECONDS = 2.45;
const INTRO_DOOR_CLOSE_SECONDS = 0.9;
const INTRO_LAMP_RELOCK_SECONDS = 0.45;
const INTRO_WALK_OVERLAP = 0.2;
const INTRO_SECURE_OVERLAP = 0.15;
const INTRO_LAMP_RELOCK_OFFSET = 0.55;
const INTRO_TOTAL_SECONDS = INTRO_APPROACH_SECONDS - INTRO_WALK_OVERLAP + INTRO_WALK_SECONDS;
const GREEN_EMISSIVE = new THREE.Color(0x00ff9c);
const RED_EMISSIVE = new THREE.Color(0xff3344);
@Injectable({ providedIn: 'root' })
export class CameraTourService {
  private readonly engine = inject(ThreeEngineService);
  private activeTimeline: gsap.core.Timeline | null = null;
  private dwellCall: gsap.core.Tween | null = null;
  private tourStopped = false;
  flyToScreen(screen: ScreenConfig, onArrived?: (screen: ScreenConfig) => void): void {
    this.stopAll();
    const moved = this.buildFlyTimeline(screen.cameraPosition, screen.targetPosition, () =>
      onArrived?.(screen),
    );
    if (moved) moved.play();
  }
  resetView(onDone?: () => void): void {
    this.stopAll();
    const aspect =
      typeof window !== 'undefined' ? window.innerWidth / Math.max(1, window.innerHeight) : 16 / 9;
    const homePos = getResponsiveHomeCameraPosition(aspect);
    const moved = this.buildFlyTimeline(homePos, HOME_TARGET_POSITION, onDone);
    if (moved) moved.play();
  }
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
      if (!screen) return;
      const timeline = this.buildFlyTimeline(screen.cameraPosition, screen.targetPosition, () => {
        if (this.tourStopped) return;
        callbacks.onScreenArrive?.(screen, index);
        this.dwellCall = gsap.delayedCall(TOUR_DWELL_SECONDS, () => step(index + 1));
      });
      timeline?.play();
    };
    step(0);
  }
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
  playIntro(onDone?: () => void): boolean {
    if (!this.engine.isReady) return false;
    this.stopAll();
    const camera = this.engine.cameraInstance;
    const controls = this.engine.controlsInstance;
    controls.enabled = false;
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
    timeline.to(
      camera.position,
      {
        z: this.engine.doorZ + INTRO_DOORBELL_GAP,
        duration: INTRO_APPROACH_SECONDS,
        ease: 'power2.out',
      },
      0,
    );
    timeline.addLabel('walk-through', `-=${INTRO_WALK_OVERLAP}`);
    if (lamp) {
      timeline.to(
        lamp.emissive,
        {
          r: GREEN_EMISSIVE.r,
          g: GREEN_EMISSIVE.g,
          b: GREEN_EMISSIVE.b,
          duration: INTRO_LAMP_FLIP_SECONDS,
        },
        0.12,
      );
    }
    panels.forEach((panel) => {
      timeline.to(
        panel.position,
        {
          x: panel.userData['openX'] as number,
          duration: INTRO_DOOR_OPEN_SECONDS,
          ease: 'power3.inOut',
        },
        0.18,
      );
    });
    timeline.to(
      camera.position,
      { x: home.x, y: home.y, z: home.z, duration: INTRO_WALK_SECONDS, ease: 'power3.inOut' },
      'walk-through',
    );
    timeline.addLabel('secure', `-=${INTRO_SECURE_OVERLAP}`);
    panels.forEach((panel) => {
      timeline.to(
        panel.position,
        {
          x: panel.userData['closedX'] as number,
          duration: INTRO_DOOR_CLOSE_SECONDS,
          ease: 'power2.inOut',
        },
        'secure',
      );
    });
    if (lamp) {
      timeline.to(
        lamp.emissive,
        {
          r: RED_EMISSIVE.r,
          g: RED_EMISSIVE.g,
          b: RED_EMISSIVE.b,
          duration: INTRO_LAMP_RELOCK_SECONDS,
        },
        `secure+=${INTRO_LAMP_RELOCK_OFFSET}`,
      );
    }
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
  private buildFlyTimeline(
    cameraPos: readonly [number, number, number],
    targetPos: readonly [number, number, number],
    onComplete?: () => void,
  ): gsap.core.Timeline | null {
    if (!this.engine.isReady) return null;
    const camera = this.engine.cameraInstance;
    const controls = this.engine.controlsInstance;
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
      {
        x: cameraPos[0],
        y: cameraPos[1],
        z: cameraPos[2],
        duration: FLY_DURATION_SECONDS,
        ease: 'power2.inOut',
      },
      0,
    );
    timeline.to(
      controls.target,
      {
        x: targetPos[0],
        y: targetPos[1],
        z: targetPos[2],
        duration: FLY_DURATION_SECONDS,
        ease: 'power2.inOut',
      },
      0,
    );
    timeline.to({}, { duration: FLY_DURATION_SECONDS, onUpdate: () => controls.update() }, 0);
    this.activeTimeline = timeline;
    return timeline;
  }
}
