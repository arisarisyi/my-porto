import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CERTIFICATIONS,
  EDUCATION,
  EXPERIENCES,
  PERSONAL_INFO,
  PROJECTS,
  SKILL_CATEGORIES,
  SOCIAL_LINKS,
  type PortfolioMode,
} from '../../core/data/portfolio.data';
import { type ScreenConfig } from '../../core/config/screens.config';
import { AudioService } from '../../core/services/audio.service';
import { UiStateService } from '../../core/services/ui-state.service';

@Component({
  selector: 'app-screen-detail',
  imports: [FormsModule],
  templateUrl: './screen-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenDetailComponent {
  protected readonly ui = inject(UiStateService);
  private readonly audio = inject(AudioService);

  readonly navigateScreen = output<ScreenConfig>();
  readonly closeModal = output<void>();

  protected readonly info = PERSONAL_INFO;
  protected readonly education = EDUCATION;
  protected readonly socials = SOCIAL_LINKS;
  protected readonly certs = CERTIFICATIONS;

  protected readonly showAllExperiences = signal(false);
  protected readonly showAllSkills = signal(false);
  protected readonly projectCategory = signal<'ALL' | 'Security' | 'Backend' | 'Observability'>('ALL');
  protected readonly copiedField = signal<string | null>(null);

  protected readonly contactName = signal('');
  protected readonly contactEmail = signal('');
  protected readonly contactMessage = signal('');

  protected readonly isPentest = computed(() => this.ui.portfolioMode() === 'PENTEST');
  protected readonly lang = computed(() => this.ui.currentLang());
  protected readonly screen = computed(() => this.ui.activeScreen());

  protected readonly filteredExperiences = computed(() => {
    const mode = this.ui.portfolioMode();
    if (this.showAllExperiences()) return EXPERIENCES;
    return EXPERIENCES.filter((e) => e.modes.includes(mode));
  });

  protected readonly filteredProjects = computed(() => {
    const cat = this.projectCategory();
    if (cat === 'ALL') return PROJECTS;
    return PROJECTS.filter((p) => p.category === cat);
  });

  protected readonly filteredSkills = computed(() => {
    const mode = this.ui.portfolioMode();
    if (this.showAllSkills()) return SKILL_CATEGORIES;
    return SKILL_CATEGORIES.filter((s) => s.modes.includes(mode));
  });

  protected readonly sortedCerts = computed(() => {
    const mode = this.ui.portfolioMode();
    return [...CERTIFICATIONS].sort((a, b) => {
      const aMatch = a.highlightModes?.includes(mode) ? 0 : 1;
      const bMatch = b.highlightModes?.includes(mode) ? 0 : 1;
      return aMatch - bMatch;
    });
  });

  protected switchMode(mode: PortfolioMode): void {
    if (this.ui.portfolioMode() === mode) return;
    this.ui.portfolioMode.set(mode);
    this.audio.playModeSwitch(mode);
  }

  protected stepScreen(delta: -1 | 1): void {
    const currentIdx = this.ui.activeScreenIndex();
    if (currentIdx < 0) return;
    const total = this.ui.screens.length;
    const nextIdx = (currentIdx + delta + total) % total;
    this.audio.playClick();
    this.navigateScreen.emit(this.ui.screens[nextIdx]);
  }

  protected async copyText(value: string, field: string): Promise<void> {
    this.audio.playClick();
    try {
      await navigator.clipboard.writeText(value);
      this.copiedField.set(field);
      setTimeout(() => {
        if (this.copiedField() === field) {
          this.copiedField.set(null);
        }
      }, 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  }

  protected submitMailto(event: Event): void {
    event.preventDefault();
    this.audio.playClick();
    const name = this.contactName().trim();
    const email = this.contactEmail().trim();
    const message = this.contactMessage().trim();
    const subject = encodeURIComponent(`Portfolio Inquiry from ${name || 'Visitor'}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.open(`mailto:${this.info.email}?subject=${subject}&body=${body}`, '_blank');
  }
}
