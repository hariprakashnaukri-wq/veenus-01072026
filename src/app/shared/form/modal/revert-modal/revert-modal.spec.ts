import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RevertModal } from './revert-modal';

describe('RevertModal', () => {
  let component: RevertModal;
  let fixture: ComponentFixture<RevertModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RevertModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RevertModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
