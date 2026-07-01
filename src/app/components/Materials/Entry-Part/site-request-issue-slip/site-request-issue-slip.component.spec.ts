import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SiteRequestIssueSlipComponent } from './site-request-issue-slip.component';

describe('SiteRequestIssueSlipComponent', () => {
  let component: SiteRequestIssueSlipComponent;
  let fixture: ComponentFixture<SiteRequestIssueSlipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SiteRequestIssueSlipComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SiteRequestIssueSlipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
