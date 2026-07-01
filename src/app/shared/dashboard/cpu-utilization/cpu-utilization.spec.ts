import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CpuUtilization } from './cpu-utilization';

describe('CpuUtilization', () => {
  let component: CpuUtilization;
  let fixture: ComponentFixture<CpuUtilization>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CpuUtilization]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CpuUtilization);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
