import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingRwoviewModel } from './pending-rwoview-model';

describe('PendingRwoviewModel', () => {
  let component: PendingRwoviewModel;
  let fixture: ComponentFixture<PendingRwoviewModel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingRwoviewModel]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingRwoviewModel);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
