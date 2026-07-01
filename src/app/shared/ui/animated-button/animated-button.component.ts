import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgIconComponent } from '@ng-icons/core';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';
export type ButtonType = 'button' | 'submit' | 'reset';
export type TextColor = 'primary' | 'secondary';

interface SizeConfig {
  padding: string;
  textSize: string;
  textHeight: number;
  iconSize: string;
  iconContainer: string;
  iconSpacing: number;
  fontWeight: string;
}

@Component({
  selector: 'app-animated-button',
  standalone: true,
  imports: [CommonModule, RouterModule, NgIconComponent],
  templateUrl: './animated-button.component.html',
  styles: [
    `
      .animated-button-container {
        transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
      }

      .overflow-hidden {
        overflow: hidden;
      }

      .tracking-tighter {
        letter-spacing: -0.05em;
      }

      button:focus-visible,
      a:focus-visible {
        outline: 2px solid #3b82f6;
        outline-offset: 2px;
      }

      [aria-disabled='true'] {
        pointer-events: none;
      }
    `,
  ],
})

export class AnimatedButtonComponent {
  @Input() isDownloadBtn: boolean = false;
  @Input() arrowIcon: string = '';
  @Input() text: string = '';
  @Input() textColor: TextColor = 'secondary';
  @Input() href: string = '#';
  @Input() className: string = '';
  @Input() showArrow: boolean = true;
  @Input() icon?: TemplateRef<any>;
  @Input() disabled: boolean = false;
  @Input() size: ButtonSize = 'md';
  @Input() fullWidth: boolean = false;
  @Input() type: ButtonType = 'button';

  @Output() buttonClick = new EventEmitter<Event>();

  isHovered: boolean = false;

  private sizeConfig: Record<ButtonSize, SizeConfig> = {
    sm: {
      padding: 'px-6 py-2',
      textSize: 'text-sm',
      textHeight: 24,
      iconSize: 'w-5 h-5',
      iconContainer: 'w-6 h-6',
      iconSpacing: 24,
      fontWeight: 'font-medium',
    },
    md: {
      padding: 'px-7 py-2',
      textSize: 'text-lg',
      textHeight: 32,
      iconSize: 'w-6 h-6',
      iconContainer: 'w-7 h-7',
      iconSpacing: 28,
      fontWeight: 'font-medium',
    },
    lg: {
      padding: 'px-10 py-3',
      textSize: 'text-lg',
      textHeight: 36,
      iconSize: 'w-7 h-7',
      iconContainer: 'w-9 h-9',
      iconSpacing: 36,
      fontWeight: 'font-medium',
    },
    xl: {
      padding: 'px-12 py-4',
      textSize: 'text-xl',
      textHeight: 44,
      iconSize: 'w-8 h-8',
      iconContainer: 'w-11 h-11',
      iconSpacing: 44,
      fontWeight: 'font-medium',
    },
  };

  get config(): SizeConfig {
    return this.sizeConfig[this.size];
  }

  get shouldRenderAsButton(): boolean {
    return !!(
      this.buttonClick.observers.length > 0 &&
      (this.href === '#' || this.href === '' || !this.href)
    );
  }

  get baseClasses(): string {
    // Base structure classes
    const baseStructure =
      'group relative inline-flex items-center rounded-full transition-colors';

    // Width and padding classes
    const widthClasses = this.fullWidth
      ? 'pl-5 pr-2 py-2 w-full justify-between'
      : this.config.padding;

    // Disabled state classes
    const disabledClasses = this.disabled
      ? 'opacity-50 cursor-not-allowed'
      : 'cursor-pointer';

    // FIXED: Always include border, even for download buttons
    const borderClass = 'border border-[#00579B]';

    return `${baseStructure} ${widthClasses} ${this.config.textSize} ${this.config.fontWeight} ${borderClass} ${disabledClasses} ${this.className}`;
  }

  get buttonStyles(): { [key: string]: string } {
    const styles: { [key: string]: string } = {};

    // Text and border colors based on textColor
    if (this.isDownloadBtn) {
      styles['color'] = '#00579B';
      styles['border-color'] = '#00579B';
      styles['background-color'] = 'transparent'; // transparent background
    } else if (this.textColor === 'primary') {
      styles['color'] = '#ffffff'; // white text
      styles['border-color'] = '#00579B';
      styles['background-color'] = '#00579B'; // primary background
    } else {
      styles['color'] = '#ffffff'; // white text
      styles['border-color'] = '#6b7280';
      styles['background-color'] = '#6b7280'; // secondary background
    }

    return styles;
  }

  onMouseEnter(): void {
    if (!this.disabled) {
      this.isHovered = true;
    }
  }

  onMouseLeave(): void {
    this.isHovered = false;
  }

  onButtonClick(event: Event): void {
    if (!this.disabled) {
      this.buttonClick.emit(event);
    }
  }

  getTextTransform(): string {
    return this.isHovered
      ? `translateY(-${this.config.textHeight}px)`
      : 'translateY(0px)';
  }

  getIconTransformX(): string {
    return this.isHovered
      ? `translateX(-${this.config.iconSpacing}px)`
      : 'translateX(0px)';
  }

  getIconTransformY(): string {
    return this.isHovered
      ? `translateY(-${this.config.iconSpacing}px)`
      : 'translateY(0px)';
  }

  getIconContainerStyles(): { [key: string]: string } {
    // For download button, return transparent styles
    if (this.isDownloadBtn) {
      return {
        color: '#00579B',
        'background-color': 'transparent',
      };
    }

    if (this.textColor === 'primary') {
      return {
        color: '#C8E3F8',
        'background-color': '#00579B',
      };
    } else {
      return {
        color: '#00579B',
        'background-color': '#C8E3F8',
      };
    }
  }
}
