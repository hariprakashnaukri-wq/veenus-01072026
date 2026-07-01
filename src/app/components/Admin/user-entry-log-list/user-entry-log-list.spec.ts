import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserEntryLogList } from './user-entry-log-list';

describe('UserEntryLogList', () => {
  let component: UserEntryLogList;
  let fixture: ComponentFixture<UserEntryLogList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserEntryLogList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserEntryLogList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
