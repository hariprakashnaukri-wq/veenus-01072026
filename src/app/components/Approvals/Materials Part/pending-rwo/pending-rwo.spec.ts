import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingRwo } from './pending-rwo';

describe('PendingRwo', () => {
  let component: PendingRwo;
  let fixture: ComponentFixture<PendingRwo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingRwo]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingRwo);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
