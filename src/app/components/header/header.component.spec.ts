import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeaderComponent } from './header.component';
import { MenuService } from './menu.service';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Module } from './menu.interfaces';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideAnimations } from '@angular/platform-browser/animations';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let menuServiceSpy: jasmine.SpyObj<MenuService>;

  // Mock data
  const mockModules: Module[] = [
    {
      moduleId: 1,
      moduleName: 'Home',
      moduleSqno: 1,
      subModules: []
    },
    {
      moduleId: 2,
      moduleName: 'Dashboard',
      moduleSqno: 2,
      subModules: [
        {
          subModuleId: 1,
          subModuleName: 'Analytics',
          subModuleSqno: 1,
          menuTypes: [
            {
              menuType: 'Standard',
              menus: [
                {
                  menuId: 1,
                  menuName: 'Reports',
                  menuSqno: 1,
                  actionName: 'Index',
                  controllerName: 'Reports',
                  route: '/reports'
                }
              ]
            }
          ]
        }
      ]
    }
  ];

  beforeEach(async () => {
    // Create spy for MenuService
    const spy = jasmine.createSpyObj('MenuService', ['loadMenus', 'isSimpleDropdown']);
    spy.loadMenus.and.returnValue(of(mockModules));
    spy.isSimpleDropdown.and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        provideAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MenuService, useValue: spy }
      ]
    }).compileComponents();

    menuServiceSpy = TestBed.inject(MenuService) as jasmine.SpyObj<MenuService>;

    // Clear localStorage before each test
    localStorage.clear();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Component Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should have default property values', () => {
      expect(component.modules).toEqual([]);
      expect(component.isMenuLoading).toBe(true);
      expect(component.isDark).toBe(false);
      expect(component.faMoon).toBeDefined();
      expect(component.faSun).toBeDefined();
    });

    it('should load menu on init', () => {
      fixture.detectChanges();

      expect(menuServiceSpy.loadMenus).toHaveBeenCalledWith(2);
      expect(component.modules).toEqual(mockModules);
      expect(component.isMenuLoading).toBe(false);
    });

    it('should check dark mode from localStorage on init', () => {
      localStorage.setItem('darkMode', 'true');

      fixture.detectChanges();

      expect(component.isDark).toBe(true);
    });
  });

  describe('Menu Loading', () => {
    it('should set loading state correctly', () => {
      expect(component.isMenuLoading).toBe(true);

      fixture.detectChanges();

      expect(component.isMenuLoading).toBe(false);
    });

    it('should handle menu load error', () => {
      menuServiceSpy.loadMenus.and.returnValue(
        throwError(() => new Error('Network error'))
      );
      spyOn(console, 'error');

      fixture.detectChanges();

      expect(component.isMenuLoading).toBe(false);
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('Dark Mode', () => {
    it('should toggle dark mode', () => {
      component.isDark = false;

      component.toggleDarkMode();

      expect(component.isDark).toBe(true);
      expect(localStorage.getItem('darkMode')).toBe('true');
    });

    it('should toggle dark mode off', () => {
      component.isDark = true;

      component.toggleDarkMode();

      expect(component.isDark).toBe(false);
      expect(localStorage.getItem('darkMode')).toBe('false');
    });
  });

  describe('Helper Methods', () => {
    it('should prevent default on doSomething', () => {
      const event = jasmine.createSpyObj('Event', ['preventDefault']);
      spyOn(console, 'log');

      component.doSomething(event);

      expect(event.preventDefault).toHaveBeenCalled();
      expect(console.log).toHaveBeenCalledWith('Link clicked!');
    });

    it('should get module icon', () => {
      const icon = component.getModuleIcon('Home');

      expect(icon).toBeDefined();
      expect(typeof icon).toBe('string');
    });

    it('should get menu icon', () => {
      const icon = component.getMenuIcon('Dashboard');

      expect(icon).toBeDefined();
      expect(typeof icon).toBe('string');
    });
  });

  describe('Dropdown Detection', () => {
    it('should detect module with dropdown', () => {
      const moduleWithDropdown: Module = {
        moduleId: 1,
        moduleName: 'Test',
        moduleSqno: 1,
        subModules: [{
          subModuleId: 1,
          subModuleName: 'Sub',
          subModuleSqno: 1,
          menuTypes: []
        }]
      };

      expect(component.hasDropdown(moduleWithDropdown)).toBe(true);
    });

    it('should detect module without dropdown', () => {
      const moduleWithoutDropdown: Module = {
        moduleId: 1,
        moduleName: 'Test',
        moduleSqno: 1,
        subModules: []
      };

      expect(component.hasDropdown(moduleWithoutDropdown)).toBe(false);
    });

    it('should handle undefined subModules', () => {
      const moduleWithoutDropdown: any = { moduleName: 'Test' };

      const result = component.hasDropdown(moduleWithoutDropdown);
      expect(result).toBeFalsy();
    });

    it('should delegate isSimpleDropdown to service', () => {
      const module = mockModules[0];

      component.isSimpleDropdown(module);

      expect(menuServiceSpy.isSimpleDropdown).toHaveBeenCalledWith(module);
    });
  });

  describe('Template Integration', () => {
    it('should render brand name', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement;
      const brand = compiled.querySelector('.navbar-brand');

      expect(brand).toBeTruthy();
      expect(brand.textContent).toContain('CMS UI');
    });

    it('should render search form', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement;
      const searchForm = compiled.querySelector('form[role="search"]');

      expect(searchForm).toBeTruthy();
    });

    it('should show loading state before menu loads', () => {
      // Test loading state property
      expect(component.isMenuLoading).toBe(true);

      // After detectChanges, menu will be loaded due to our mock
      fixture.detectChanges();

      // Now it should be false
      expect(component.isMenuLoading).toBe(false);
    });

    it('should render notification badge', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement;
      const badge = compiled.querySelector('.badge.bg-danger');

      expect(badge).toBeTruthy();
      expect(badge.textContent.trim()).toBe('3');
    });

    it('should render offcanvas elements', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement;
      const profileOffcanvas = compiled.querySelector('#profileOffcanvas');
      const notificationsOffcanvas = compiled.querySelector('#notificationsOffcanvas');

      expect(profileOffcanvas).toBeTruthy();
      expect(notificationsOffcanvas).toBeTruthy();
    });
  });
});
