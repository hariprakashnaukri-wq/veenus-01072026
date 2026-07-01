import { Component, Renderer2, Inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { DOCUMENT, NgFor, NgIf } from '@angular/common';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { MenuService } from './menu.service';
import { Module } from './menu.interfaces';
import { getModuleIcon, getMenuIcon } from './menu-icons.config';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatIconModule, FontAwesomeModule, NgFor, NgIf, RouterLink],
  templateUrl: './header.component.html',
})

export class HeaderComponent {
  modules: Module[] = [];
  isMenuLoading: boolean = true;

  // isDark replaced by getter
  faMoon = faMoon;
  faSun = faSun;

  constructor(
    private router: Router,
    @Inject(DOCUMENT) private document: Document, // Kept if needed for other things, though less likely
    private menuService: MenuService,
    private themeService: ThemeService
  ) { }

  get isDark() {
    return this.themeService.isDark();
  }

  ngOnInit(): void {
    // Theme is initialized in ThemeService constructor
    this.loadMenu(2);
  }

  loadMenu(userId: number): void {
    this.isMenuLoading = true;
    this.menuService.loadMenus(userId).subscribe({
      next: (modules) => {
        this.modules = modules;
        this.isMenuLoading = false;
      },
      error: (error) => {
        console.error('Error loading menu:', error);
        this.isMenuLoading = false;
      }
    });
  }

  toggleDarkMode(): void {
    this.themeService.toggleDarkMode();
  }

  doSomething(event: Event): void {
    event.preventDefault();
    console.log("Link clicked!");
  }

  getModuleIcon(moduleName: string): string {
    return getModuleIcon(moduleName);
  }

  // Get icon for a menu item
  getMenuIcon(menuName: string): string {
    return getMenuIcon(menuName);
  }

  // Check if module has simple dropdown (no sections)
  isSimpleDropdown(module: Module): boolean {
    return this.menuService.isSimpleDropdown(module);
  }

  // Check if module has dropdown (has submodules)
  hasDropdown(module: Module): boolean {
    return module.subModules && module.subModules.length > 0;
  }

}
