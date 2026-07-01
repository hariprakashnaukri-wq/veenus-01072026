import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferBetweenProjectsListComponent } from './transfer-between-projects-list.component';

describe('TransferBetweenProjectsListComponent', () => {
  let component: TransferBetweenProjectsListComponent;
  let fixture: ComponentFixture<TransferBetweenProjectsListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferBetweenProjectsListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferBetweenProjectsListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
