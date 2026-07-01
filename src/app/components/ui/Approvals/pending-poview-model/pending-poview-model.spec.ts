import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingPOViewModel } from './pending-poview-model';

describe('PendingPOViewModel', () => {
  let component: PendingPOViewModel;
  let fixture: ComponentFixture<PendingPOViewModel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingPOViewModel]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingPOViewModel);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
