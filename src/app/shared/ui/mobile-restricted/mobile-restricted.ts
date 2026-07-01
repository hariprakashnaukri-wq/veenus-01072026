import { Component } from '@angular/core';
import { CommonModule, AsyncPipe } from '@angular/common';
import { MobileRestrictedService } from './mobile-restricted.service';
import { AppConfigService } from '../../../app-config.service';


@Component({
  selector: 'app-mobile-restricted-view',
  standalone: true,
  imports: [CommonModule, AsyncPipe],
  templateUrl: './mobile-restricted.html',
})
export class MobileRestrictedViewComponent {
  readonly visible$     = this.service.visible$;
  readonly isGenerating$ = this.service.isGenerating$;
  readonly success$     = this.service.success$;
  readonly error$       = this.service.error$;

  constructor(
    private service: MobileRestrictedService,
    public appConfigService:AppConfigService
  ) {}

  onDownload(): void {
    this.service.triggerDownload();
  }
}
