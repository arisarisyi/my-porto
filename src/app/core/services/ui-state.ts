import { Injectable, computed, signal } from '@angular/core';
import {
  CHARACTER_MESH_NAME,
  CHARACTER_PANEL,
  INTERACTIVE_SCREENS,
  PANORAMIC_PANELS,
  type PanoramicPanelConfig,
  type ScreenConfig,
  type ScreenId,
} from '../config/screens.config';
import { MODE_METADATA, type Lang, type PortfolioMode } from '../data/portfolio.data';
@Injectable({ providedIn: 'root' })
export class UiStateService {
  readonly activeScreen = signal<ScreenConfig | null>(null);
  readonly hoveredPanel = signal<PanoramicPanelConfig | null>(null);
  readonly isTouring = signal(false);
  readonly sceneRevealed = signal(false);
  readonly isCameraMoving = signal(false);
  readonly isMuted = signal(true);
  readonly isDarkTheme = signal(false);
  readonly currentLang = signal<Lang>('id');
  readonly portfolioMode = signal<PortfolioMode>('SE');
  readonly screens = INTERACTIVE_SCREENS;
  readonly panels = PANORAMIC_PANELS;
  readonly focusRequest = signal<{
    screen: ScreenConfig;
    nonce: number;
  } | null>(null);
  readonly tourToggleRequest = signal<{
    start: boolean;
    nonce: number;
  } | null>(null);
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
    if (meshName === CHARACTER_MESH_NAME) return CHARACTER_PANEL;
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
