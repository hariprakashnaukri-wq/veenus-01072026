import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaintenanceService } from '../../../services/api/maintenance/maintenance.service';
import { AppConfigService } from '../../../app-config.service';

@Component({
  selector: 'app-maintenance-page',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './maintenance-page.component.html',
  styles: [`
    @keyframes spin-slow {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    .animate-spin-slow {
      animation: spin-slow 6s linear infinite;
    }
  `]
})
export class MaintenancePageComponent {

  constructor
    (
      public appConfig: AppConfigService
    ) {}
  svc = inject(MaintenanceService);
}
