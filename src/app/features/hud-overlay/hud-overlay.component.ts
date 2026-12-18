import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { type ScreenConfig } from '../../core/config/screens.config';
import { PERSONAL_INFO, type Lang, type PortfolioMode } from '../../core/data/portfolio.data';
import { AudioService } from '../../core/services/audio.service';
import { CameraTourService } from '../../core/services/camera-tour.service';
import { UiStateService } from '../../core/services/ui-state.service';
import { ScreenDetailComponent } from '../screen-detail/screen-detail.component';

interface HudText {
  tour: string;
  touring: string;
  reset: string;
  instruction: string;
  audioOn: string;
  audioOff: string;
  themeDark: string;
  themeLight: string;
  language: string;
}

const HUD_TEXT: Record<Lang, HudText> = {
  id: {
    tour: 'MULAI TUR 3D',
    touring: 'HENTIKAN TUR',
    reset: 'RESET POSISI',
    instruction: 'Seret untuk putar • Klik layar 3D atau pilih stasiun di bawah • Tombol 1–6 / M / Esc',
    audioOn: 'Suara aktif',
    audioOff: 'Suara mati',
    themeDark: 'Pencahayaan gelap',
    themeLight: 'Pencahayaan terang',
    language: 'Bahasa',
  },
  en: {
    tour: 'START 3D TOUR',
    touring: 'STOP TOUR',
    reset: 'RESET VIEW',
    instruction: 'Drag to orbit • Click a 3D monitor or dock station • Keys 1–6 / M / Esc',
    audioOn: 'Sound on',
    audioOff: 'Sound off',
    themeDark: 'Dark lighting',
    themeLight: 'Light lighting',
    language: 'Language',
  },
};

@Component({
  selector: 'app-hud-overlay',
  imports: [ScreenDetailComponent],
  templateUrl: './hud-overlay.component.html',
  styleUrl: './hud-overlay.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HudOverlayComponent {
  protected readonly ui = inject(UiStateService);
  private readonly tour = inject(CameraTourService);
  private readonly audio = inject(AudioService);

  protected readonly info = PERSONAL_INFO;
  protected readonly t = computed(() => HUD_TEXT[this.ui.currentLang()]);
  protected readonly isPentest = computed(() => this.ui.portfolioMode() === 'PENTEST');

  setMode(mode: PortfolioMode): void {
    if (this.ui.portfolioMode() === mode) return;
    this.ui.portfolioMode.set(mode);
    this.audio.playModeSwitch(mode);
  }

  toggleAudio(): void {
    const nextMuted = !this.ui.isMuted();
    this.ui.isMuted.set(nextMuted);
    this.audio.setMuted(nextMuted);
  }

  toggleTheme(): void {
    this.ui.isDarkTheme.update((dark) => !dark);
    this.audio.playClick();
  }

  setLanguage(lang: Lang): void {
    if (this.ui.currentLang() === lang) return;
    this.ui.currentLang.set(lang);
    this.audio.playClick();
  }

  jumpToScreen(screen: ScreenConfig): void {
    if (this.ui.isCameraMoving()) return;
    if (this.ui.isTouring()) {
      this.tour.stopAll();
      this.ui.isTouring.set(false);
    }

    this.ui.activeScreen.set(null);
    this.ui.isCameraMoving.set(true);
    this.audio.playClick();
    this.audio.playTransition();

    this.tour.flyToScreen(screen, (arrived) => {
      this.ui.isCameraMoving.set(false);
      this.ui.activeScreen.set(arrived);
    });
  }

  startTour(): void {
    if (this.ui.isTouring()) {
      this.endTour();
      return;
    }
    this.audio.playClick();
    this.ui.activeScreen.set(null);
    this.ui.isTouring.set(true);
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
  }

  endTour(): void {
    this.audio.playClick();
    this.tour.stopAll();
    this.ui.isTouring.set(false);
    this.ui.activeScreen.set(null);
    this.ui.isCameraMoving.set(false);
    this.tour.resetView();
  }

  closeDetail(): void {
    this.audio.playClick();
    this.ui.activeScreen.set(null);
    if (this.ui.isTouring()) return;
    this.tour.resetView();
  }
}
