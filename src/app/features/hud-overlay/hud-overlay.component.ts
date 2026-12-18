import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { type ScreenConfig } from '../../core/config/screens.config';
import { PERSONAL_INFO, type Lang, type PortfolioMode } from '../../core/data/portfolio.data';
import { AudioService } from '../../core/services/audio.service';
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
    this.audio.playClick();
    this.audio.playTransition();
    // NOTE: do NOT set isCameraMoving here — the 3D chunk's focus effect
    // checks this flag when it consumes the request, so setting it before
    // the request would make the executor drop it and lock the flag on.
    this.ui.requestFocus(screen);
  }

  startTour(): void {
    this.audio.playClick();
    if (this.ui.isTouring()) {
      this.endTour();
      return;
    }
    this.ui.activeScreen.set(null);
    this.ui.isTouring.set(true);
    this.ui.requestTourToggle(true);
  }

  endTour(): void {
    this.audio.playClick();
    this.ui.requestTourToggle(false);
  }

  closeDetail(): void {
    this.audio.playClick();
    this.ui.activeScreen.set(null);
    if (this.ui.isTouring()) return;
    this.ui.requestResetView();
  }
}
