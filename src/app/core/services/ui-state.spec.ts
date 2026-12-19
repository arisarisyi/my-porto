import { TestBed } from '@angular/core/testing';
import {
  CHARACTER_MESH_NAME,
  CHARACTER_PANEL,
  INTERACTIVE_SCREENS,
  PANORAMIC_PANELS,
} from '../config/screens.config';
import { UiStateService } from './ui-state';
describe('UiStateService', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({}).compileComponents();
  });
  it('issues strictly increasing nonces so each HUD command is consumed exactly once', () => {
    const ui = TestBed.inject(UiStateService);
    const first = INTERACTIVE_SCREENS[0]!;
    const second = INTERACTIVE_SCREENS[1]!;
    ui.requestFocus(first);
    const req1 = ui.focusRequest();
    expect(req1).not.toBeNull();
    ui.requestFocus(second);
    const req2 = ui.focusRequest();
    expect(req2!.nonce).toBe(req1!.nonce + 1);
    ui.requestTourToggle(true);
    ui.requestTourToggle(false);
    const toggles = ui.tourToggleRequest();
    expect(ui.tourToggleRequest()!.nonce).toBe(toggles!.nonce);
    expect(ui.resetRequestNonce()).toBe(0);
    ui.requestResetView();
    ui.requestResetView();
    expect(ui.resetRequestNonce()).toBe(2);
  });
  it('resolves the virtual character panel to the profile station', () => {
    const ui = TestBed.inject(UiStateService);
    expect(ui.findPanelByMeshName(CHARACTER_MESH_NAME)).toBe(CHARACTER_PANEL);
    expect(ui.findPanelByMeshName(CHARACTER_PANEL.meshName)!.stationId).toBe('profile');
    expect(ui.findPanelByMeshName('screen_contact')!.stationId).toBe('contact');
    expect(ui.findPanelByMeshName('not_a_panel')).toBeNull();
  });
  it('routes panel mesh names through their station mapping', () => {
    const ui = TestBed.inject(UiStateService);
    expect(ui.findScreenByMeshName('screen_telemetry')?.id).toBe('projects');
    expect(ui.findScreenByMeshName('screen_security')?.id).toBe('projects');
    expect(ui.findScreenByMeshName(CHARACTER_MESH_NAME)?.id).toBe('profile');
    expect(ui.findScreenByMeshName('screen_experience')?.id).toBe('experience');
    expect(ui.findScreenByMeshName('unknown_mesh')).toBeNull();
  });
  it('tracks the active screen index and mode metadata', () => {
    const ui = TestBed.inject(UiStateService);
    expect(ui.activeScreenIndex()).toBe(-1);
    ui.activeScreen.set(INTERACTIVE_SCREENS[2]!);
    expect(ui.activeScreenIndex()).toBe(2);
    ui.activeScreen.set(null);
    expect(ui.activeScreenIndex()).toBe(-1);
    expect(PANORAMIC_PANELS.length).toBe(10);
    expect(ui.activeModeMeta().accentHex).toBe('#06b6d4');
    ui.portfolioMode.set('PENTEST');
    expect(ui.activeModeMeta().accentHex).toBe('#ef4444');
  });
});
