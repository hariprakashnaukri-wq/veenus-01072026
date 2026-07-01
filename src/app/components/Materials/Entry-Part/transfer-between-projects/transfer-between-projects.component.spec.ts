import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferBetweenProjectsComponent } from './transfer-between-projects.component';

describe('TransferBetweenProjectsComponent', () => {
  let component: TransferBetweenProjectsComponent;
  let fixture: ComponentFixture<TransferBetweenProjectsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferBetweenProjectsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferBetweenProjectsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
