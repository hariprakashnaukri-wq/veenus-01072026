/* cpu-utilization.component.ts */
import { Component, OnInit, ViewChild, ElementRef, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import 'chartjs-adapter-date-fns';

Chart.register(...registerables);

interface CpuDataPoint {
  time: number;
  user: number;
  system: number;
  wait: number;
}

@Component({
  selector: 'app-cpu-utilization',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-xl p-6 border">
      <canvas #chartCanvas></canvas>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class CpuUtilizationComponent implements OnInit, OnDestroy {
  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;
  @Input() cpuData: CpuDataPoint[] = [];

  chart: Chart | undefined;
  private updateInterval: any;

  ngOnInit() {
    if (this.cpuData.length === 0) {
      this.generateSampleData();
    }
    this.createChart();
    this.startRealTimeUpdate();
  }

  ngOnDestroy() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    if (this.chart) {
      this.chart.destroy();
    }
  }

  generateSampleData() {
    const now = Date.now();
    const interval = 5000;
    for (let i = 0; i < 50; i++) {
      this.cpuData.push({
        time: now - (49 - i) * interval,
        user: Math.random() * 0.4 + 0.2,
        system: Math.random() * 0.3 + 0.1,
        wait: Math.random() * 0.2 + 0.05,
      });
    }
  }

  createChart() {
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    // Create gradients matching the style
    const userGradient = ctx.createLinearGradient(0, 0, 0, 400);
    userGradient.addColorStop(0, 'rgba(100, 181, 246, 0.5)');
    userGradient.addColorStop(1, 'rgba(100, 181, 246, 0.02)');

    const systemGradient = ctx.createLinearGradient(0, 0, 0, 400);
    systemGradient.addColorStop(0, 'rgba(33, 150, 243, 0.6)');
    systemGradient.addColorStop(1, 'rgba(33, 150, 243, 0.02)');

    const waitGradient = ctx.createLinearGradient(0, 0, 0, 400);
    waitGradient.addColorStop(0, 'rgba(25, 118, 210, 0.7)');
    waitGradient.addColorStop(1, 'rgba(25, 118, 210, 0.02)');

    const config: ChartConfiguration = {
      type: 'line',
      data: {
        labels: this.cpuData.map((d) => new Date(d.time)),
        datasets: [
          {
            label: 'User',
            data: this.cpuData.map((d) => d.user * 100),
            backgroundColor: userGradient,
            borderColor: '#64b5f6',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#64b5f6',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 2,
          },
          {
            label: 'System',
            data: this.cpuData.map((d) => d.system * 100),
            backgroundColor: systemGradient,
            borderColor: '#2196f3',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#2196f3',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 2,
          },
          {
            label: 'Wait',
            data: this.cpuData.map((d) => d.wait * 100),
            backgroundColor: waitGradient,
            borderColor: '#1976d2',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#1976d2',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        // CHANGE: Set maintainAspectRatio: true and aspectRatio: 2.5 to match construction graph's proportions
        maintainAspectRatio: true,
        aspectRatio: 2.5,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'rect',
              padding: 15,
              font: {
                size: 11,
                weight: 500,
                family: "'Inter', 'system-ui', sans-serif",
              },
              color: '#64748b',
              boxWidth: 12,
              boxHeight: 12,
            },
          },
          tooltip: {
            enabled: true,
            mode: 'index',
            intersect: false,
            backgroundColor: 'rgba(255, 255, 255, 0.98)',
            titleColor: '#1e293b',
            bodyColor: '#475569',
            borderColor: '#e2e8f0',
            borderWidth: 1,
            padding: 12,
            boxPadding: 6,
            usePointStyle: true,
            displayColors: true,
            titleFont: {
              size: 12,
              weight: 600,
              family: "'Inter', 'system-ui', sans-serif",
            },
            bodyFont: {
              size: 11,
              weight: 500,
              family: "'Inter', 'system-ui', sans-serif",
            },
            callbacks: {
              title: (items) => {
                const date = items[0].parsed.x ? new Date(items[0].parsed.x) : new Date();
                return date.toLocaleString('en-US', {
                  day: '2-digit',
                  month: 'short',
                  year: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });
              },
              label: (item) => {
                return ` ${item.dataset.label}: ${item.formattedValue}%`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: 'rgba(226, 232, 240, 0.5)',
              drawTicks: false,
            },
            border: {
              display: false,
            },
            ticks: {
              padding: 8,
              color: '#94a3b8',
              font: {
                size: 10,
                weight: 500,
                family: "'Inter', 'system-ui', sans-serif",
              },
              callback: (value) => value + '%',
            },
          },
          x: {
            type: 'time',
            time: {
              unit: 'minute',
              displayFormats: {
                minute: 'HH:mm',
                hour: 'HH:mm',
              },
            },
            grid: {
              display: false,
            },
            border: {
              display: false,
            },
            ticks: {
              padding: 8,
              color: '#94a3b8',
              font: {
                size: 10,
                weight: 500,
                family: "'Inter', 'system-ui', sans-serif",
              },
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 8,
            },
          },
        },
        animation: {
          duration: 750,
          easing: 'easeInOutQuart',
        },
        interaction: {
          intersect: false,
          mode: 'index',
        },
      },
    };

    this.chart = new Chart(ctx, config);
  }

  startRealTimeUpdate() {
    this.updateInterval = setInterval(() => {
      if (this.cpuData.length > 0 && this.chart) {
        const lastTime = this.cpuData[this.cpuData.length - 1].time;
        this.cpuData.push({
          time: lastTime + 5000,
          user: Math.random() * 0.4 + 0.2,
          system: Math.random() * 0.3 + 0.1,
          wait: Math.random() * 0.2 + 0.05,
        });

        // Keep only last 50 points
        if (this.cpuData.length > 50) {
          this.cpuData.shift();
        }

        this.chart.data.labels = this.cpuData.map((d) => new Date(d.time));
        this.chart.data.datasets[0].data = this.cpuData.map((d) => d.user * 100);
        this.chart.data.datasets[1].data = this.cpuData.map((d) => d.system * 100);
        this.chart.data.datasets[2].data = this.cpuData.map((d) => d.wait * 100);
        this.chart.update('none');
      }
    }, 5000);
  }
}
