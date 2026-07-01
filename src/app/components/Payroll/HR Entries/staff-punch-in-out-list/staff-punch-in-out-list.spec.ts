import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PunchInOutList } from './staff-punch-in-out-list';

describe('PunchInOutList', () => {
  let component: PunchInOutList;
  let fixture: ComponentFixture<PunchInOutList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PunchInOutList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PunchInOutList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
