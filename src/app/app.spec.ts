import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { CHARACTER_MESH_NAME, INTERACTIVE_SCREENS, PANORAMIC_PANELS } from './core/config/screens.config';
import {
  CERTIFICATIONS,
  EXPERIENCES,
  PERSONAL_INFO,
  PROJECTS,
} from './core/data/portfolio.data';
import { UiStateService } from './core/services/ui-state.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should expose 6 primary stations and 10 panoramic video wall panels', () => {
    expect(INTERACTIVE_SCREENS.length).toBe(6);
    expect(PANORAMIC_PANELS.length).toBe(10);

    PANORAMIC_PANELS.forEach((panel) => {
      expect(panel.meshName.startsWith('screen_')).toBe(true);
      expect(panel.cameraPosition.length).toBe(3);
      expect(panel.targetPosition.length).toBe(3);
    });
  });

  it('should map panoramic wing panels to portfolio stations and switch modes', () => {
    const ui = TestBed.inject(UiStateService);
    expect(PERSONAL_INFO.name).toBe('Imam Al Arisyi');
    expect(EXPERIENCES.length).toBeGreaterThanOrEqual(4);
    expect(PROJECTS.length).toBeGreaterThanOrEqual(5);
    expect(CERTIFICATIONS.length).toBeGreaterThanOrEqual(6);

    expect(ui.findScreenByMeshName(CHARACTER_MESH_NAME)?.id).toBe('profile');
    expect(ui.findScreenByMeshName('screen_overview')?.id).toBe('profile');
    expect(ui.findScreenByMeshName('screen_security')?.id).toBe('projects');
    expect(ui.findScreenByMeshName('screen_architecture')?.id).toBe('skills');

    expect(ui.portfolioMode()).toBe('SE');
    expect(ui.activeModeMeta().accentHex).toBe('#06b6d4');

    ui.portfolioMode.set('PENTEST');
    expect(ui.activeModeMeta().accentHex).toBe('#ef4444');
  });
});
