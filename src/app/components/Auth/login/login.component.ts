import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
  Inject,
  PLATFORM_ID,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { gsap } from 'gsap';
import { Router } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../../services/api/auth/auth.service';
import { ToastService } from '../../../services/ui/toast/toast.service';
import { AppConfigService } from '../../../app-config.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './login.component.html',
  standalone: true,
})
export class LoginComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('loginForm') loginForm!: ElementRef;
  @ViewChild('leftPanel') leftPanel!: ElementRef;
  @ViewChild('emailInput') emailInput!: ElementRef;
  @ViewChild('passwordInput') passwordInput!: ElementRef;

  loginFormGroup!: FormGroup;
  showPassword = false;
  isSubmitting = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toast: ToastService,
    @Inject(PLATFORM_ID) private platformId: Object,
    public appConfig: AppConfigService
  ) { }

  ngOnInit(): void {
    // ── Redirect if already authenticated ──────────────────────────────────
    // When the user navigates to /login while already having a valid session
    // (e.g. pressing back after logout, or opening a bookmarked /login URL),
    // check the server and skip straight to /dashboard.
    if (this.auth.getAccessToken()) {
      this.auth.isAuthenticated()
        .pipe(takeUntil(this.destroy$))
        .subscribe(valid => {
          if (valid) this.router.navigate(['/dashboard'], { replaceUrl: true });
        });
    }

    this.loginFormGroup = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
      rememberDevice: [false],
    });
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => this.initAnimations(), 0);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initAnimations(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from(this.leftPanel.nativeElement, { x: -100, opacity: 0, duration: 1 })
      .from('.form-container', { x: 100, opacity: 0, duration: 1 }, '-=0.8')
      .from('.form-element', { y: 30, opacity: 0, stagger: 0.1, duration: 0.6 }, '-=0.5');

    gsap.to('.svg-container', {
      y: -20,
      duration: 2,
      repeat: -1,
      yoyo: true,
      ease: 'power1.inOut',
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;

    if (isPlatformBrowser(this.platformId)) {
      gsap.to('.password-icon', {
        rotation: 360,
        duration: 0.5,
        ease: 'back.out(1.7)',
      });
    }
  }

  onSubmit(): void {
    if (this.loginFormGroup.invalid) {
      this.loginFormGroup.markAllAsTouched();

      const noUsername = !this.loginFormGroup.get('username')?.value;
      const noPassword = !this.loginFormGroup.get('password')?.value;

      if (noUsername && noPassword) {
        this.toast.warning('Fields Required', 'Please enter your username and password.');
      } else if (noUsername) {
        this.toast.warning('Username Required', 'Please enter your username to continue.');
      } else if (noPassword) {
        this.toast.warning('Password Required', 'Please enter your password to continue.');
      }

      this.shakeForm();
      return;
    }

    // Guard: prevent double-submission if already in flight
    if (this.isSubmitting) return;

    this.isSubmitting = true;
    const { username, password } = this.loginFormGroup.value;

    this.auth.login({ username, password })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (!res.success) {
            // ── Login failed (server returned success: false) ──────────────
            this.isSubmitting = false;
            this.toast.error('Login Failed', res.message || 'Invalid username or password.');
            this.shakeForm();
            return;
          }

          // ── Login succeeded ────────────────────────────────────────────
          // Tokens are already stored by AuthService.login().
          // Navigate to /dashboard — the authGuard will verify the session
          // server-side and allow or block entry.
          // Do NOT reset isSubmitting here — keep the button disabled until
          // navigation fully completes so the user cannot double-click.
          this.toast.success('Welcome Back!', "You've logged in successfully.");

          this.router.navigate(['/dashboard'], { replaceUrl: true }).then(navigated => {
            // navigated = true  → guard allowed entry, we're on /dashboard
            // navigated = false → guard blocked (very unlikely right after login,
            //                     but handle gracefully)
            if (!navigated) {
              this.isSubmitting = false;
              this.toast.error('Redirect Failed', 'Could not navigate to dashboard. Please try again.');
            }
            // If navigated = true, the component will be destroyed shortly —
            // no need to reset isSubmitting.
          });
        },
        error: (err) => {
          // ── Network / server error ─────────────────────────────────────
          this.isSubmitting = false;
          const msg =
            err?.error?.message ||
            err?.message ||
            'Something went wrong. Please try again.';
          this.toast.error('Login Failed', msg);
          this.shakeForm();
        },
      });
  }

  shakeForm(): void {
    if (isPlatformBrowser(this.platformId)) {
      gsap.to('.form-container', {
        x: -10,
        duration: 0.1,
        repeat: 5,
        yoyo: true,
        ease: 'power1.inOut',
      });
    }
  }

  onInputFocus(event: FocusEvent): void {
    if (isPlatformBrowser(this.platformId)) {
      const inputContainer = (event.target as HTMLElement).closest('.input-wrapper');
      if (inputContainer) {
        gsap.to(inputContainer, { scale: 1.02, duration: 0.3, ease: 'power2.out' });
      }
    }
  }

  onInputBlur(event: FocusEvent): void {
    if (isPlatformBrowser(this.platformId)) {
      const inputContainer = (event.target as HTMLElement).closest('.input-wrapper');
      if (inputContainer) {
        gsap.to(inputContainer, { scale: 1, duration: 0.3, ease: 'power2.out' });
      }
    }
  }

  get usernameError(): string {
    const control = this.loginFormGroup.get('username');
    if (control?.hasError('required')) return 'Username is required';
    return '';
  }

  get passwordError(): string {
    const control = this.loginFormGroup.get('password');
    if (control?.hasError('required')) return 'Password is required';
    return '';
  }
}
