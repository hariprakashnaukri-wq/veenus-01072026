import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdvancePendingList } from './advance-pending-list';

describe('AdvancePendingList', () => {
  let component: AdvancePendingList;
  let fixture: ComponentFixture<AdvancePendingList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdvancePendingList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdvancePendingList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
