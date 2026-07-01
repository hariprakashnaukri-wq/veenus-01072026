import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InwardPending } from './inward-pending';

describe('InwardPending', () => {
  let component: InwardPending;
  let fixture: ComponentFixture<InwardPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InwardPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InwardPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
