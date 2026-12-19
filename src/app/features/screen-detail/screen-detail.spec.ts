import { TestBed } from '@angular/core/testing';
import { type WritableSignal } from '@angular/core';
import {
  EXPERIENCES,
  PROJECTS,
  SKILL_CATEGORIES,
  type ExperienceItem,
  type ProjectItem,
  type SkillCategory,
} from '../../core/data/portfolio.data';
import { UiStateService } from '../../core/services/ui-state';
import { ScreenDetailComponent } from './screen-detail';
interface DetailInternals {
  showAllExperiences: WritableSignal<boolean>;
  showAllSkills: WritableSignal<boolean>;
  projectCategory: WritableSignal<ProjectItem['category'] | 'ALL'>;
  filteredExperiences: () => ExperienceItem[];
  filteredProjects: () => ProjectItem[];
  filteredSkills: () => SkillCategory[];
  sortedCerts: () => {
    id: string;
    highlightModes?: string[];
  }[];
}
describe('ScreenDetailComponent filters', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScreenDetailComponent],
    }).compileComponents();
  });
  it('filters experiences by portfolio mode, with a show-all override', () => {
    const fixture = TestBed.createComponent(ScreenDetailComponent);
    const detail = fixture.componentInstance as unknown as DetailInternals;
    const ui = TestBed.inject(UiStateService);
    expect(detail.filteredExperiences().every((e) => e.modes.includes(ui.portfolioMode()))).toBe(
      true,
    );
    ui.portfolioMode.set('PENTEST');
    const pentestIds = new Set(detail.filteredExperiences().map((e) => e.id));
    expect(pentestIds.size).toBeGreaterThan(0);
    expect(detail.filteredExperiences().every((e) => e.modes.includes('PENTEST'))).toBe(true);
    detail.showAllExperiences.set(true);
    expect(detail.filteredExperiences().length).toBe(EXPERIENCES.length);
    detail.showAllExperiences.set(false);
    expect(detail.filteredExperiences().every((e) => e.modes.includes('PENTEST'))).toBe(true);
  });
  it('filters projects by category, defaulting to ALL', () => {
    const fixture = TestBed.createComponent(ScreenDetailComponent);
    const detail = fixture.componentInstance as unknown as DetailInternals;
    expect(detail.filteredProjects().length).toBe(PROJECTS.length);
    detail.projectCategory.set('Backend');
    expect(detail.filteredProjects().every((p) => p.category === 'Backend')).toBe(true);
    detail.projectCategory.set('ALL');
    expect(detail.filteredProjects().length).toBe(PROJECTS.length);
  });
  it('filters skill categories by portfolio mode, with a show-all override', () => {
    const fixture = TestBed.createComponent(ScreenDetailComponent);
    const detail = fixture.componentInstance as unknown as DetailInternals;
    const ui = TestBed.inject(UiStateService);
    expect(detail.filteredSkills().every((s) => s.modes.includes(ui.portfolioMode()))).toBe(true);
    ui.portfolioMode.set('PENTEST');
    expect(detail.filteredSkills().every((s) => s.modes.includes('PENTEST'))).toBe(true);
    detail.showAllSkills.set(true);
    expect(detail.filteredSkills().length).toBe(SKILL_CATEGORIES.length);
  });
  it('sorts certifications so mode-highlighted ones come first', () => {
    const fixture = TestBed.createComponent(ScreenDetailComponent);
    const detail = fixture.componentInstance as unknown as DetailInternals;
    const ui = TestBed.inject(UiStateService);
    const assertHighlightedPrefix = (mode: string): void => {
      const certs = detail.sortedCerts();
      const isHighlighted = (c: { highlightModes?: string[] }): boolean =>
        c.highlightModes?.includes(mode) ?? false;
      const boundary = certs.findIndex((c) => !isHighlighted(c));
      const cut = boundary === -1 ? certs.length : boundary;
      expect(certs.slice(0, cut).every(isHighlighted)).toBe(true);
      expect(certs.slice(cut).every((c) => !isHighlighted(c))).toBe(true);
    };
    ui.portfolioMode.set('SE');
    assertHighlightedPrefix('SE');
    ui.portfolioMode.set('PENTEST');
    assertHighlightedPrefix('PENTEST');
  });
});
