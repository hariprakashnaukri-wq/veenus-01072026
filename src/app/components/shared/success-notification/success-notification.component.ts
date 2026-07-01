import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-success-notification',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './success-notification.component.html',

})
export class SuccessNotificationComponent implements OnInit, OnDestroy {
  @Input() title: string = 'Success';
  @Input() message: string = 'Operation completed successfully';
  @Input() countdownSeconds: number = 3;
  @Input() showCountdown: boolean = true;
  @Input() showProgressBar: boolean = true;
  @Input() showGoToListButton: boolean = true;
  @Input() goToListButtonText: string = 'Go to List Page';

  @Output() dismiss = new EventEmitter<void>();
  @Output() goToList = new EventEmitter<void>();

  currentCountdown: number = 0;
  private countdownInterval: any = null;
  isClosing: boolean = false;

  ngOnInit(): void {
    this.currentCountdown = this.countdownSeconds;
    if (this.showCountdown) {
      this.startCountdown();
    }
    // Add blur to body when modal opens
    this.addBodyBlur();
    // Scroll to center the success notification card
    this.scrollToCenter();
  }

  ngOnDestroy(): void {
    this.clearCountdown();
    // Remove blur from body when modal closes
    this.removeBodyBlur();
  }

  private addBodyBlur(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.add('modal-open');
    }
  }

  private removeBodyBlur(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.remove('modal-open');
    }
  }

  private scrollToCenter(): void {
    if (typeof window !== 'undefined') {
      // Calculate the center position of the viewport
      const viewportHeight = window.innerHeight;
      const centerPosition = viewportHeight / 2;

      // Scroll to center the modal
      window.scrollTo({
        top: centerPosition - 140, // Offset to account for modal height
        behavior: 'smooth'
      });
    }
  }

  private startCountdown(): void {
    this.countdownInterval = setInterval(() => {
      this.currentCountdown--;
      if (this.currentCountdown <= 0) {
        this.clearCountdown();
        this.goToList.emit();
      }
    }, 1000);
  }

  private clearCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  onDismiss(): void {
    this.clearCountdown();
    this.isClosing = true;
    this.removeBodyBlur();
    // Add a small delay for the fade-out animation
    setTimeout(() => {
      this.dismiss.emit();
    }, 300);
  }

  onGoToList(): void {
    this.clearCountdown();
    this.isClosing = true;
    this.removeBodyBlur();
    // Add a small delay for the fade-out animation
    setTimeout(() => {
      this.goToList.emit();
    }, 300);
  }

  getCountdownText(): string {
    return `${this.currentCountdown} second${this.currentCountdown !== 1 ? 's' : ''}`;
  }

  @HostListener('window:beforeunload')
  cleanup(): void {
    this.removeBodyBlur();
  }
}
