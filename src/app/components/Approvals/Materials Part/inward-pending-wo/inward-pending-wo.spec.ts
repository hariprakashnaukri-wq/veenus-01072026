import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InwardPendingWo } from './inward-pending-wo';

describe('InwardPendingWo', () => {
  let component: InwardPendingWo;
  let fixture: ComponentFixture<InwardPendingWo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InwardPendingWo]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InwardPendingWo);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
