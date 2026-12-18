import { Injectable, computed, signal } from '@angular/core';
import {
  CHARACTER_CAMERA_POSE,
  CHARACTER_MESH_NAME,
  INTERACTIVE_SCREENS,
  PANORAMIC_PANELS,
  type PanoramicPanelConfig,
  type ScreenConfig,
  type ScreenId,
} from '../config/screens.config';
import { MODE_METADATA, type Lang, type PortfolioMode } from '../data/portfolio.data';

/**
 * Single source of truth for all 2D-HUD and 3D-state signals.
 */
@Injectable({ providedIn: 'root' })
export class UiStateService {
  readonly activeScreen = signal<ScreenConfig | null>(null);
  readonly hoveredPanel = signal<PanoramicPanelConfig | null>(null);
  readonly isTouring = signal(false);

  /**
   * True once the boot screen starts its exit animation and hands off to the
   * 3D room. Drives the camera establishing shot and the HUD staggered entry.
   */
  readonly sceneRevealed = signal(false);
  readonly isCameraMoving = signal(false);
  readonly isMuted = signal(true);
  /** Studio architectural lighting (false) vs midnight dark SOC (true). */
  readonly isDarkTheme = signal(false);
  readonly currentLang = signal<Lang>('id');
  readonly portfolioMode = signal<PortfolioMode>('SE');

  readonly screens = INTERACTIVE_SCREENS;
  readonly panels = PANORAMIC_PANELS;

  /**
   * One-shot camera commands issued by the HUD and executed by the lazy 3D
   * chunk. The HUD never imports the Three.js/GSAP services directly — this
   * keeps them in a deferred chunk and out of the initial bundle. Each
   * request carries a nonce so a command is consumed exactly once.
   */
  readonly focusRequest = signal<{ screen: ScreenConfig; nonce: number } | null>(null);
  readonly tourToggleRequest = signal<{ start: boolean; nonce: number } | null>(null);
  readonly resetRequestNonce = signal(0);

  requestFocus(screen: ScreenConfig): void {
    this.focusRequest.set({ screen, nonce: this.nextNonce() });
  }

  requestTourToggle(start: boolean): void {
    this.tourToggleRequest.set({ start, nonce: this.nextNonce() });
  }

  requestResetView(): void {
    this.resetRequestNonce.update((n) => n + 1);
  }

  private seq = 0;
  private nextNonce(): number {
    return ++this.seq;
  }

  readonly activeModeMeta = computed(() => MODE_METADATA[this.portfolioMode()]);

  readonly activeScreenIndex = computed(() => {
    const active = this.activeScreen();
    if (!active) return -1;
    return this.screens.findIndex((s) => s.id === active.id);
  });

  findPanelByMeshName(meshName: string): PanoramicPanelConfig | null {
    if (meshName === CHARACTER_MESH_NAME) {
      return {
        meshName: CHARACTER_MESH_NAME,
        stationId: 'profile',
        visualKind: 'profile',
        angleStartDeg: 180,
        angleEndDeg: 180,
        yMin: 0.14,
        yMax: 2.6,
        hoverTitle: {
          id: 'Imam Al Arisyi • Lihat Profil',
          en: 'Imam Al Arisyi • View Profile',
        },
        cameraPosition: CHARACTER_CAMERA_POSE.cameraPosition,
        targetPosition: CHARACTER_CAMERA_POSE.targetPosition,
      };
    }
    return this.panels.find((p) => p.meshName === meshName) ?? null;
  }

  findScreenByMeshName(meshName: string): ScreenConfig | null {
    if (meshName === CHARACTER_MESH_NAME) {
      return this.findScreenById('profile');
    }
    const direct = this.screens.find((s) => s.meshName === meshName);
    if (direct) return direct;
    const panel = this.findPanelByMeshName(meshName);
    return panel ? this.findScreenById(panel.stationId) : null;
  }

  findScreenById(id: ScreenId): ScreenConfig | null {
    return this.screens.find((s) => s.id === id) ?? null;
  }
}
