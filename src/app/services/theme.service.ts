import { Injectable, Inject, PLATFORM_ID, signal, effect } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import * as DarkReader from 'darkreader';

@Injectable({
    providedIn: 'root'
})
export class ThemeService {
    isDark = signal<boolean>(false);

    constructor(
        @Inject(DOCUMENT) private document: Document,
        @Inject(PLATFORM_ID) private platformId: Object
    ) {
        if (isPlatformBrowser(this.platformId)) {
            // Fix CORS issues with external stylesheets (e.g. CDNs)
            DarkReader.setFetchMethod(window.fetch);

            // Initialize from localStorage or system preference
            const savedTheme = localStorage.getItem('darkMode');
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

            const shouldBeDark = savedTheme === 'true' || (savedTheme === null && systemDark);
            this.isDark.set(shouldBeDark);

            this.applyTheme(shouldBeDark);
        }
    }

    toggleDarkMode() {
        console.log('ThemeService: Toggling dark mode');
        this.isDark.update(val => {
            console.log('ThemeService: Updating signal from:', val, 'to:', !val);
            return !val;
        });
        this.applyTheme(this.isDark());
    }

    private applyTheme(isDark: boolean) {
        if (isPlatformBrowser(this.platformId)) {
            console.log('ThemeService: Applying theme using DarkReader. isDark:', isDark);

            if (isDark) {
                this.document.documentElement.classList.add('dark');
                DarkReader.enable({
                    brightness: 100,
                    contrast: 100,
                    sepia: 0,
                    darkSchemeBackgroundColor: '#0d0d0d',
                    darkSchemeTextColor: '#e2e8f0',
                }, {
                    invert: [],
                    css: `
            /* ── Images: no filter ── */
            img, video, [role="img"], svg image {
                filter: none !important;
            }

            /* ── Page bg ── */
            body, html { background-color: #1c1c1e !important; }
            app-sidenavbar, app-sidenavbar > div, app-sidenavbar .bg-white {
                background-color: #2c2c2e !important;
                border-color: #3a3a3c !important;
                color: #f2f2f7 !important;
            }
            app-sidenavbar .sticky { background-color: #2c2c2e !important; }
            app-sidenavbar .sticky input,
            app-sidenavbar input[type="text"],
            app-sidenavbar input[type="search"],
            app-sidenavbar input {
                background-color: #1c1c1e !important;
                border-color: #3a3a3c !important;
                color: #f2f2f7 !important;
                box-shadow: none !important;
                outline: none !important;
            }
            app-sidenavbar .sticky input:focus,
            app-sidenavbar input[type="text"]:focus,
            app-sidenavbar input[type="search"]:focus,
            app-sidenavbar input:focus {
                border-color: #636366 !important;
                box-shadow: none !important;
                outline: none !important;
            }
            app-topnavbar, app-topnavbar > div,
            app-topnavbar .bg-white {
                background-color: #2c2c2e !important;
                border-color: #3a3a3c !important;
            }

            /* ── Kill blue focus rings ── */
            input:focus, textarea:focus, select:focus {
                outline: none !important;
                box-shadow: 0 0 0 2px #3a3a3c !important;
                border-color: #636366 !important;
            }

            /* ── Main card — lifted surface ── */
            .form-container {
                background-color: #2c2c2e !important;
                border: none !important;
                box-shadow: 0 2px 20px rgba(0,0,0,0.5) !important;
                color: #f2f2f7 !important;
            }

            /* ── Other white panels ── */
            .bg-white, .rounded-2xl, .modal-content, .dropdown-menu, .card {
                background-color: #2c2c2e !important;
                color: #f2f2f7 !important;
            }

            /* ── Restore border on dropdown trigger & textarea ── */
            app-form-input > div > div > button,
            app-form-input textarea,
            textarea {
                border: 1px solid #3a3a3c !important;
            }

            /* ── Dropdown option buttons — no border ── */
            app-form-input .max-h-60 button {
                border: none !important;
            }

            /* ── Gray sections — sunken ── */
            .bg-gray-50 { background-color: #1c1c1e !important; border-radius: 8px !important; }
            .bg-gray-100 { background-color: #1c1c1e !important; }

            /* ── All inputs — sunken ── */
            input:not([type="checkbox"]):not([type="radio"]):not([type="date"]),
            textarea, select, .form-control {
                background-color: #1c1c1e !important;
                border-color: #3a3a3c !important;
                color: #f2f2f7 !important;
            }

            /* ── Preserve red validation border ── */
            input.border-red-500, textarea.border-red-500, select.border-red-500 {
                border-color: #ef4444 !important;
            }

            /* Date input — transparent bg */
            input[type="date"] {
                background-color: transparent !important;
                border-color: #3a3a3c !important;
                color: #f2f2f7 !important;
            }

            /* ── Readonly/disabled ── */
            input[readonly], input:disabled, textarea[readonly], textarea:disabled {
                background-color: #1c1c1e !important;
                color: #636366 !important;
            }

            /* ── Table ── */
            table { background-color: #1c1c1e !important; }
            th { background-color: inherit !important; color: #f2f2f7 !important; border-right: 1px solid rgba(255,255,255,0.3) !important; border-bottom: 2px solid rgba(255,255,255,0.2) !important; border-top: none !important; border-left: none !important; }
            td { background-color: #1c1c1e !important; color: #ebebf5 !important; border-color: #38383a !important; }
            tr:hover td { background-color: #2c2c2e !important; }

            /* ── Navbar search ── */
            app-topnavbar input[type="search"], .rounded-full input {
                background-color: transparent !important;
                border: none !important;
                color: #f2f2f7 !important;
            }
            app-topnavbar .rounded-full.border {
                background-color: #1c1c1e !important;
                border-color: #3a3a3c !important;
            }

            /* ── Keep blue/red buttons vibrant ── */
            .bg-blue-600 { background-color: #2563eb !important; }
            .bg-red-500, .bg-red-600 { background-color: #dc2626 !important; }

            /* ── Dashboard panels ── */
            app-project-wise-filter .rounded-xl,
            app-supplier-wise-filter .rounded-xl,
            app-material-head-wise-filter .rounded-xl,
            app-project-wise-filter .rounded-2xl,
            app-supplier-wise-filter .rounded-2xl,
            app-material-head-wise-filter .rounded-2xl {
                background-color: #2c2c2e !important;
                border-color: #3a3a3c !important;
            }
            app-project-wise-filter .min-h-screen,
            app-supplier-wise-filter .min-h-screen,
            app-material-head-wise-filter .min-h-screen {
                background-color: #1c1c1e !important;
            }
            app-project-wise-filter .bg-blue-50,
            app-supplier-wise-filter .bg-blue-50,
            app-material-head-wise-filter .bg-blue-50 {
                background-color: #1e3a5f !important;
            }
            app-project-wise-filter .bg-blue-100,
            app-supplier-wise-filter .bg-blue-100,
            app-material-head-wise-filter .bg-blue-100 {
                background-color: #1e3a5f !important;
            }
            app-project-wise-filter .bg-gray-100,
            app-supplier-wise-filter .bg-gray-100,
            app-material-head-wise-filter .bg-gray-100 {
                background-color: #38383a !important;
            }
          `,
                    ignoreInlineStyle: [],
                    ignoreImageAnalysis: [],
                    disableStyleSheetsProxy: true
                });
                localStorage.setItem('darkMode', 'true');
            } else {
                this.document.documentElement.classList.remove('dark');
                DarkReader.disable();
                localStorage.setItem('darkMode', 'false');
            }
        }
    }
}
