/* construction-graph.component.ts */
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-construction-graph',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-xl p-6 border ">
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
export class ConstructionGraphComponent implements OnInit {
  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;

  chart: Chart | undefined;
  selectedPeriod = 'Month';
  periods = ['Week', 'Month', 'Quarter', 'Year'];

  ngOnInit() {
    this.createChart();
  }

  createChart() {
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(249, 115, 22, 0.8)');
    gradient.addColorStop(1, 'rgba(249, 115, 22, 0.1)');

    const config: ChartConfiguration = {
      type: 'bar',
      data: {
        labels: [
          'Site A',
          'Site B',
          'Site C',
          'Site D',
          'Site E',
          'Site F',
          'Site G',
          'Site H',
          'Site I',
          'Site J',
        ],
        datasets: [
          {
            label: 'Completion Rate (%)',
            data: [71, 55, 50, 65, 71, 92, 68, 38, 54, 60],
            backgroundColor: gradient,
            borderColor: 'rgba(249, 115, 22, 1)',
            borderWidth: 2,
            borderRadius: 8,
            borderSkipped: false,
            barPercentage: 0.7,
            categoryPercentage: 0.8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2.5,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleColor: '#fff',
            bodyColor: '#fff',
            padding: 12,
            borderColor: 'rgba(249, 115, 22, 0.5)',
            borderWidth: 1,
            displayColors: false,
            callbacks: {
              title: (items) => `${items[0].label}`,
              label: (item) => `Completion: ${item.formattedValue}%`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: 'rgba(148, 163, 184, 0.1)',
              drawTicks: false,
            },
            border: {
              display: false,
            },
            ticks: {
              padding: 10,
              color: '#64748b',
              font: {
                size: 12,
                weight: 500,
              },
              callback: (value) => value + '%',
            },
          },
          x: {
            grid: {
              display: false,
            },
            border: {
              display: false,
            },
            ticks: {
              padding: 10,
              color: '#64748b',
              font: {
                size: 12,
                weight: 500,
              },
            },
          },
        },
        animation: {
          duration: 1500,
          easing: 'easeInOutQuart',
          delay: (context) => {
            return context.dataIndex * 100;
          },
        },
        interaction: {
          intersect: false,
          mode: 'index',
        },
      },
    };

    this.chart = new Chart(ctx, config);
  }

  changePeriod(period: string) {
    this.selectedPeriod = period;

    // Animate chart update
    if (this.chart) {
      // Generate new random data for demo purposes
      const newData = Array.from({ length: 10 }, () => Math.floor(Math.random() * 60) + 30);
      this.chart.data.datasets[0].data = newData;
      this.chart.update('active');
    }
  }
}
