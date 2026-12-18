import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommandCenterComponent } from './features/command-center/command-center.component';
import { HudOverlayComponent } from './features/hud-overlay/hud-overlay.component';
import { LoadingScreenComponent } from './features/loading-screen/loading-screen.component';

@Component({
  selector: 'app-root',
  imports: [CommandCenterComponent, HudOverlayComponent, LoadingScreenComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
