import {
  Component,
  ViewChild,
  ElementRef,
  effect,
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectorRef,
  untracked,
} from '@angular/core';
import { gsap } from 'gsap';
import { SuccessModalService } from './SucessModalService';
import { Router } from '@angular/router';
 
@Component({
  selector: 'app-success-modal',
  templateUrl: './success-modal.html',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SuccessModalComponent {
  @ViewChild('modalCard') modalCard!: ElementRef<HTMLDivElement>;
  @ViewChild('lottie') lottie!: ElementRef<HTMLElement>;
 
  visible = this.modalService.visible;
  config = this.modalService.config;
  constructor(
    private modalService: SuccessModalService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    let autoHideTimer: any = null;
    effect(() => {
      const isVisible = this.visible();
      const config = this.config();
 
      untracked(() => {
        if (isVisible) {
          clearTimeout(autoHideTimer);

          autoHideTimer = setTimeout(() => {
            this.onClose();


            if (config.autoRedirectUrl) {
              setTimeout(() => {
                this.router.navigate([config.autoRedirectUrl]);
              }, 300);
            }
          }, config.autoHideDuration ?? 3000); // default: 3 seconds
 
          this.cdr.markForCheck();
          setTimeout(() => {
            this.cdr.detectChanges();
            this.animateIn();
          }, 10);
        } else {
          clearTimeout(autoHideTimer);
        }
      });
    });
  }
  private animateIn() {
    if (!this.modalCard) {
      console.error('modalCard ViewChild not found!');
      return;
    }
    const card = this.modalCard.nativeElement;
    const lottieEl = this.lottie?.nativeElement;
 
    gsap.set(card, { scale: 0.8, opacity: 0 });
    if (lottieEl) gsap.set(lottieEl, { y: -50, opacity: 0 });
 
    gsap.to(card, {
      scale: 1,
      opacity: 1,
      duration: 0.5,
      ease: 'back.out(1.7)',
    });
 
    if (lottieEl) {
      gsap.to(lottieEl, {
        y: 0,
        opacity: 1,
        duration: 0.8,
        delay: 0.2,
        ease: 'bounce.out',
      });
    }
  }
 
  onClose() {
    if (!this.modalCard) {
      console.warn('modalCard not available, forcing hide');
      this.modalService.hide();
      return;
    }
 
    const card = this.modalCard.nativeElement;
 
    gsap.to(card, {
      scale: 0.85,
      opacity: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        this.modalService.hide();
      },
    });
  }
 
  onCTA() {
    this.config().onCTA?.();
    this.onClose();
  }
}
 
 