import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TopInfoCardComponent } from '../../shared/dashboard/top-info-card/top-info-card';
import { ConstructionGraphComponent } from "../../shared/dashboard/construction-graph/construction-graph";
import { CpuUtilizationComponent } from "../../shared/dashboard/cpu-utilization/cpu-utilization";

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, TopInfoCardComponent, ConstructionGraphComponent, CpuUtilizationComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  // Dynamic data for cards
  revenueData = {
    value: 4999,
    change: '+12%',
    progressLines: [
      { percentage: 100, color: '#059669' },
      { percentage: 25, color: '#10b981' },
      { percentage: 0, color: '#34d399' },
    ],
  };

  usersData = {
    value: 2769,
    change: '+12%',
    progressLines: [
      { percentage: 100, color: '#2563eb' },
      { percentage: 100, color: '#3b82f6' },
      { percentage: 15, color: '#60a5fa' },
    ],
  };

  conversionData = {
    value: 499,
    change: '+12%',
    progressLines: [
      { percentage: 100, color: '#d97706' },
      { percentage: 100, color: '#f59e0b' },
      { percentage: 10, color: '#fbbf24' },
    ],
  };

  engagementData = {
    value: 1775,
    change: '+12%',
    progressLines: [
      { percentage: 100, color: '#dc2626' },
      { percentage: 100, color: '#ef4444' },
      { percentage: 10, color: '#f87171' },
    ],
  };
}
