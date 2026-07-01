import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InwardListReport } from './inward-list-report';

describe('InwardListReport', () => {
  let component: InwardListReport;
  let fixture: ComponentFixture<InwardListReport>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InwardListReport]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InwardListReport);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
