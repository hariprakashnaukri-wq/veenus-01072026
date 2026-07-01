import {
  Component,
  OnInit,
  ElementRef,
  ViewChild,
  AfterViewInit,
  PLATFORM_ID,
  Inject,
  ChangeDetectorRef,
  OnDestroy,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { gsap } from 'gsap';
import {
  NotificationService,
  MenuItem,
} from '../../../../services/api/common/notification-services';
import { NotificationSidenavService } from '../../../../services/api/common/notificationsidenav-modal';
import { Subscription } from 'rxjs';
import { ThemeService } from '../../../../services/theme.service';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../../../services/api/auth/auth.service';
import { Router } from '@angular/router';
import { ProfileService } from '../../../../services/api/auth/profile.service';

@Component({
  selector: 'app-topnavbar',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule],
  templateUrl: './topnavbar.html',
})
export class TopnavbarComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('logo') logo?: ElementRef;
  @ViewChild('searchBar') searchBar?: ElementRef;
  @ViewChild('searchInput') searchInput?: ElementRef;
  @ViewChild('fullscreenIcon') fullscreenIcon?: ElementRef;
  @ViewChild('notificationIcon') notificationIcon?: ElementRef;
  @ViewChild('messageIcon') messageIcon?: ElementRef;
  @ViewChild('avatar') avatar?: ElementRef;
  @ViewChild('avatarContainer') avatarContainer?: ElementRef;
  @ViewChild('dropdown') dropdown?: ElementRef;
  @ViewChild('smallSearchModal') smallSearchModal?: ElementRef;
  @ViewChild('bigSearchModal') bigSearchModal?: ElementRef;
  @ViewChild('bigSearchModalOverlay') bigSearchModalOverlay?: ElementRef;
  @ViewChild('bigSearchInput') bigSearchInput?: ElementRef;
  @ViewChild('searchBarContainer') searchBarContainer?: ElementRef;

  // Mobile menu references
  @ViewChild('burgerBtn') burgerBtn?: ElementRef;
  @ViewChild('burgerLine1') burgerLine1?: ElementRef;
  @ViewChild('burgerLine2') burgerLine2?: ElementRef;
  @ViewChild('burgerLine3') burgerLine3?: ElementRef;
  @ViewChild('mobileSidebar') mobileSidebar?: ElementRef;
  @ViewChild('mobileOverlay') mobileOverlay?: ElementRef;
  @ViewChild('mobileMenuItems') mobileMenuItems?: ElementRef;
  @ViewChild('mobileSearchInput') mobileSearchInput?: ElementRef;

  isDropdownOpen = false;
  isMobileMenuOpen = false;
  isSmallSearchOpen = false;
  isBigSearchOpen = false;
  isFullscreen = false;
  searchQuery = '';
  notificationCount = 0;

  faMoon = faMoon;
  faSun = faSun;

  private clickListener?: (e: Event) => void;
  private animationAttempts = 0;
  private maxAnimationAttempts = 10;
  private notificationSubscription?: Subscription;

  searchResults = [
    'Dashboard Overview',
    'User Management',
    'Analytics Report',
    'Settings Panel',
    'Recent Activity',
  ];

  menuItems = [
    {
      label: 'Profile',
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>',
    },
    {
      label: 'Settings',
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    },
    {
      label: 'Help & Support',
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    },
    {
      label: 'Privacy',
      icon: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
    },
  ];

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef,
    private notificationService: NotificationService,
    private notificationSidenavService: NotificationSidenavService,
    private themeService: ThemeService,
    private authService: AuthService,          // ← add this
    private router: Router,
    private profileService: ProfileService,
  ) { }

  get isDark() {
    return this.themeService.isDark();
  }

    get profileDisplayName(): string {
    return this.profileService.displayName;
  }

  get profileInitials(): string {
    return this.profileService.initials;
  }

  get profileEmployeeName(): string {
    return this.profileService.profile()?.employeeName?.trim() || '';
  }

  get profileUserName(): string {
    return this.profileService.profile()?.userName?.trim() || '';
  }

  get profileUserType(): string {
    return this.profileService.profile()?.userType || '';
  }

  get profileUserId(): string {
    return this.profileService.profile()?.userId || '';
  }

  toggleDarkMode() {
    console.log('TopnavbarComponent: Toggle button clicked');
    this.themeService.toggleDarkMode();
  }

  ngOnInit(): void {
    // Subscribe to notification count
    this.notificationSubscription = this.notificationService.notificationCount$.subscribe(
      (count) => {
        this.notificationCount = count;
        this.cdr.detectChanges();
      }
    );

    // Load notifications
    this.notificationService.refreshNotificationCount(1, 'A');

    this.profileService.fetchProfile().subscribe();

    if (isPlatformBrowser(this.platformId)) {
      this.clickListener = (e: Event) => {
        const target = e.target as HTMLElement;

        // Close dropdown if click outside
        if (
          this.avatarContainer?.nativeElement &&
          !this.avatarContainer.nativeElement.contains(target)
        ) {
          if (this.isDropdownOpen) this.closeDropdown();
        }

        // Close small search modal if click outside
        if (
          this.isSmallSearchOpen &&
          this.searchBar?.nativeElement &&
          !this.searchBar.nativeElement.contains(target) &&
          this.smallSearchModal?.nativeElement &&
          !this.smallSearchModal.nativeElement.contains(target)
        ) {
          this.closeSmallSearch();
        }
      };
      document.addEventListener('click', this.clickListener);
    }
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.initAnimations();
        });
      });
    }
  }

  ngOnDestroy(): void {
    if (this.clickListener && isPlatformBrowser(this.platformId)) {
      document.removeEventListener('click', this.clickListener);
    }
    if (this.notificationSubscription) {
      this.notificationSubscription.unsubscribe();
    }
  }

  initAnimations(): void {
    this.animationAttempts++;

    const allElementsReady = this.logo?.nativeElement && this.avatar?.nativeElement;

    if (!allElementsReady) {
      if (this.animationAttempts < this.maxAnimationAttempts) {
        setTimeout(() => this.initAnimations(), 100);
      }
      return;
    }

    this.ensureElementsVisible();

    // Logo animation with bounce
    if (this.logo?.nativeElement) {
      gsap.fromTo(
        this.logo.nativeElement,
        { scale: 0, rotation: -180, opacity: 0 },
        {
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'elastic.out(1, 0.5)',
        }
      );
    }

    // Search bar with slide and fade
    if (this.searchBar?.nativeElement) {
      gsap.fromTo(
        this.searchBar.nativeElement,
        { x: -100, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.7, delay: 0.2, ease: 'power3.out' }
      );
    }

    // Icons with stagger and bounce
    const icons = [];
    if (this.fullscreenIcon?.nativeElement) icons.push(this.fullscreenIcon.nativeElement);
    if (this.notificationIcon?.nativeElement) icons.push(this.notificationIcon.nativeElement);
    if (this.messageIcon?.nativeElement) icons.push(this.messageIcon.nativeElement);

    if (icons.length > 0) {
      gsap.fromTo(
        icons,
        { scale: 0, y: -20, opacity: 0 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.1,
          delay: 0.3,
          ease: 'back.out(1.7)',
        }
      );
    }

    // Avatar with rotation
    if (this.avatar?.nativeElement) {
      gsap.fromTo(
        this.avatar.nativeElement,
        { scale: 0, rotation: 360, opacity: 0 },
        {
          scale: 1,
          rotation: 0,
          opacity: 1,
          duration: 0.8,
          delay: 0.5,
          ease: 'back.out(1.5)',
        }
      );
    }

    // Burger button
    if (this.burgerBtn?.nativeElement) {
      gsap.fromTo(
        this.burgerBtn.nativeElement,
        { scale: 0, rotation: 180, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.6, delay: 0.3, ease: 'back.out(1.7)' }
      );
    }
  }

  private ensureElementsVisible(): void {
    const elements = [
      this.logo,
      this.searchBar,
      this.fullscreenIcon,
      this.notificationIcon,
      this.messageIcon,
      this.avatar,
      this.burgerBtn,
    ];

    elements.forEach((el) => {
      if (el?.nativeElement) {
        gsap.set(el.nativeElement, { clearProps: 'all' });
      }
    });
  }

  // Fullscreen functionality
  toggleFullscreen(): void {
    if (isPlatformBrowser(this.platformId)) {
      if (!this.isFullscreen) {
        this.enterFullscreen();
      } else {
        this.exitFullscreen();
      }
    }
  }

  enterFullscreen(): void {
    const elem = document.documentElement as any;

    if (this.fullscreenIcon?.nativeElement) {
      gsap.to(this.fullscreenIcon.nativeElement, {
        scale: 1.3,
        rotation: 90,
        duration: 0.3,
        ease: 'power2.out',
        onComplete: () => {
          if (this.fullscreenIcon?.nativeElement) {
            gsap.to(this.fullscreenIcon.nativeElement, {
              scale: 1,
              duration: 0.2,
            });
          }
        },
      });
    }

    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }

    this.isFullscreen = true;
  }

  exitFullscreen(): void {
    const doc = document as any;

    if (this.fullscreenIcon?.nativeElement) {
      gsap.to(this.fullscreenIcon.nativeElement, {
        scale: 1.3,
        rotation: -90,
        duration: 0.3,
        ease: 'power2.out',
        onComplete: () => {
          if (this.fullscreenIcon?.nativeElement) {
            gsap.to(this.fullscreenIcon.nativeElement, {
              scale: 1,
              duration: 0.2,
            });
          }
        },
      });
    }

    if (doc.exitFullscreen) {
      doc.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    } else if (doc.msExitFullscreen) {
      doc.msExitFullscreen();
    }

    this.isFullscreen = false;
  }

  // Search functionality
  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery = input.value;

    if (this.searchQuery.trim()) {
      this.openSmallSearch();
    } else {
      this.closeSmallSearch();
    }
  }

  onSearchFocus(): void {
    if (this.searchQuery.trim()) {
      this.openSmallSearch();
    }
  }

  onMobileSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery = input.value;
  }

  openSmallSearch(): void {
    if (this.isSmallSearchOpen) return;

    this.isSmallSearchOpen = true;
    this.cdr.detectChanges();

    requestAnimationFrame(() => {
      if (this.smallSearchModal?.nativeElement) {
        gsap.fromTo(
          this.smallSearchModal.nativeElement,
          { opacity: 0, y: -10, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
        );
      }
    });
  }

  closeSmallSearch(): void {
    if (!this.isSmallSearchOpen) return;

    if (this.smallSearchModal?.nativeElement) {
      gsap.to(this.smallSearchModal.nativeElement, {
        opacity: 0,
        y: -20,
        scale: 0.95,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          this.isSmallSearchOpen = false;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.isSmallSearchOpen = false;
    }
  }

  openBigSearch(): void {
    this.closeSmallSearch();
    this.isBigSearchOpen = true;
    this.cdr.detectChanges();

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }

    requestAnimationFrame(() => {
      if (this.bigSearchModalOverlay?.nativeElement) {
        gsap.fromTo(
          this.bigSearchModalOverlay.nativeElement,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: 'power2.out' }
        );
      }

      if (this.bigSearchModal?.nativeElement) {
        gsap.fromTo(
          this.bigSearchModal.nativeElement,
          { opacity: 0, scale: 0.8, y: 50 },
          { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(1.4)' }
        );

        setTimeout(() => {
          if (this.bigSearchInput?.nativeElement) {
            this.bigSearchInput.nativeElement.focus();
          }
        }, 300);
      }
    });
  }

  closeBigSearch(): void {
    if (this.bigSearchModalOverlay?.nativeElement) {
      gsap.to(this.bigSearchModalOverlay.nativeElement, {
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
      });
    }

    if (this.bigSearchModal?.nativeElement) {
      gsap.to(this.bigSearchModal.nativeElement, {
        opacity: 0,
        scale: 0.8,
        y: 50,
        duration: 0.4,
        ease: 'power3.in',
        onComplete: () => {
          this.isBigSearchOpen = false;
          this.cdr.detectChanges();

          if (isPlatformBrowser(this.platformId)) {
            document.body.style.overflow = '';
          }
        },
      });
    } else {
      this.isBigSearchOpen = false;
      if (isPlatformBrowser(this.platformId)) {
        document.body.style.overflow = '';
      }
    }
  }

  selectSearchResult(result: string): void {
    console.log('Selected:', result);
    this.closeBigSearch();
  }

  handleNotificationClick(): void {
    if (this.notificationIcon?.nativeElement) {
      gsap.to(this.notificationIcon.nativeElement, {
        scale: 1.3,
        rotation: 15,
        duration: 0.1,
        yoyo: true,
        repeat: 3,
        ease: 'power2.inOut',
      });
    }

    // Open notification sidenav
    this.notificationSidenavService.toggle();
  }

  handleMessageClick(): void {
    if (this.messageIcon?.nativeElement) {
      gsap.to(this.messageIcon.nativeElement, {
        scale: 1.3,
        rotation: -15,
        duration: 0.1,
        yoyo: true,
        repeat: 3,
        ease: 'power2.inOut',
      });
    }
    console.log('Messages clicked');
  }

  toggleDropdown(): void {
    this.isDropdownOpen ? this.closeDropdown() : this.openDropdown();
  }

  openDropdown(): void {
    this.isDropdownOpen = true;
    this.cdr.detectChanges();

    if (this.avatar?.nativeElement) {
      gsap.to(this.avatar.nativeElement, {
        scale: 0.95,
        rotation: 10,
        duration: 0.2,
      });
    }

    requestAnimationFrame(() => {
      if (this.dropdown?.nativeElement) {
        gsap.fromTo(
          this.dropdown.nativeElement,
          { opacity: 0, y: -20, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.7)' }
        );

        const items = this.dropdown.nativeElement?.querySelectorAll('[data-menu-item]');
        if (items.length > 0) {
          gsap.from(items, {
            x: -20,
            opacity: 0,
            duration: 0.3,
            stagger: 0.06,
            delay: 0.1,
            ease: 'power2.out',
          });
        }
      }
    });
  }

  closeDropdown(): void {
    if (this.dropdown?.nativeElement) {
      gsap.to(this.dropdown.nativeElement, {
        opacity: 0,
        y: -20,
        scale: 0.9,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          this.isDropdownOpen = false;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.isDropdownOpen = false;
    }

    if (this.avatar?.nativeElement) {
      gsap.to(this.avatar.nativeElement, {
        scale: 1,
        rotation: 0,
        duration: 0.2,
      });
    }
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen ? this.closeMobileMenu() : this.openMobileMenu();
  }

  openMobileMenu(): void {
    this.isMobileMenuOpen = true;
    this.cdr.detectChanges();

    if (
      this.burgerLine1?.nativeElement &&
      this.burgerLine2?.nativeElement &&
      this.burgerLine3?.nativeElement
    ) {
      gsap.to(this.burgerLine1.nativeElement, {
        rotation: 45,
        y: 6,
        duration: 0.3,
        ease: 'back.out(1.5)',
      });
      gsap.to(this.burgerLine2.nativeElement, {
        opacity: 0,
        scale: 0,
        duration: 0.2,
        ease: 'power2.out',
      });
      gsap.to(this.burgerLine3.nativeElement, {
        rotation: -45,
        y: -6,
        duration: 0.3,
        ease: 'back.out(1.5)',
      });
    }

    requestAnimationFrame(() => {
      if (this.mobileOverlay?.nativeElement) {
        gsap.fromTo(
          this.mobileOverlay.nativeElement,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: 'power2.out' }
        );
      }

      if (this.mobileSidebar?.nativeElement) {
        gsap.fromTo(
          this.mobileSidebar.nativeElement,
          { x: '100%' },
          { x: 0, duration: 0.5, ease: 'power3.out' }
        );
      }

      if (this.mobileMenuItems?.nativeElement) {
        const items =
          this.mobileMenuItems.nativeElement?.querySelectorAll('[data-mobile-menu-item]');
        if (items.length > 0) {
          gsap.from(items, {
            x: 50,
            opacity: 0,
            duration: 0.4,
            stagger: 0.06,
            delay: 0.3,
            ease: 'power2.out',
          });
        }
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = 'hidden';
    }
  }

  logout(): void {
    this.authService.logout() // we use tap() inside service for side-effects
  }


  closeMobileMenu(): void {
    if (
      this.burgerLine1?.nativeElement &&
      this.burgerLine2?.nativeElement &&
      this.burgerLine3?.nativeElement
    ) {
      gsap.to(this.burgerLine1.nativeElement, {
        rotation: 0,
        y: 0,
        duration: 0.3,
        ease: 'back.out(1.5)',
      });
      gsap.to(this.burgerLine2.nativeElement, {
        opacity: 1,
        scale: 1,
        duration: 0.2,
        delay: 0.1,
        ease: 'power2.out',
      });
      gsap.to(this.burgerLine3.nativeElement, {
        rotation: 0,
        y: 0,
        duration: 0.3,
        ease: 'back.out(1.5)',
      });
    }

    if (this.mobileOverlay?.nativeElement) {
      gsap.to(this.mobileOverlay.nativeElement, {
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
      });
    }

    if (this.mobileSidebar?.nativeElement) {
      gsap.to(this.mobileSidebar.nativeElement, {
        x: '100%',
        duration: 0.5,
        ease: 'power3.in',
        onComplete: () => {
          this.isMobileMenuOpen = false;
          this.cdr.detectChanges();
        },
      });
    } else {
      this.isMobileMenuOpen = false;
    }

    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = '';
    }
  }

  handleMenuClick(label: string): void {
    console.log(`${label} clicked`);
    if (this.isMobileMenuOpen) {
      this.closeMobileMenu();
    } else {
      this.closeDropdown();
    }
  }

  handleLogout(): void {
    console.log('Logout clicked');
     this.profileService.clearProfile();
    this.logout();

    if (this.isMobileMenuOpen) {
      this.closeMobileMenu();
    } else {
      this.closeDropdown();
    }
  }
}
