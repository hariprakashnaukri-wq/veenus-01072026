import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormInputComponent, SelectOption } from '../form/form-input/form-input';
import {
  faUser,
  faEnvelope,
  faLock,
  faPhone,
  faMapMarkerAlt,
  faBuilding,
  faCalendar,
  faDollarSign
} from '@fortawesome/free-solid-svg-icons';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-demo-form',
  standalone: true,
  imports: [CommonModule, FormInputComponent,FormsModule],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="text-center mb-8">
          <h1 class="text-4xl font-bold text-gray-900 mb-2">Form Input Demo</h1>
          <p class="text-gray-600">Comprehensive showcase of all input types and features</p>
        </div>

        <!-- Form Container -->
        <div class="bg-white rounded-2xl shadow-xl p-8">
          <form (ngSubmit)="onSubmit()" class="space-y-8">

            <!-- Personal Information Section -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-blue-500">
                Personal Information
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

                <!-- Text Input with Prefix Icon -->
                <app-form-input
                  label="Full Name"
                  type="text"

                  placeholder="Enter your full name"
                  [required]="true"
                  [(ngModel)]="formData.fullName"
                  name="fullName"
                    variant="outlined"
                  [clearable]="true"
                  helperText="Enter your first and last name"
                  [error]="submitted && !formData.fullName"
                  [errorMessage]="submitted && !formData.fullName ? 'Full name is required' : ''"
                ></app-form-input>

                <!-- Email Input -->
                <app-form-input
                  label="Email Address"
                  type="email"
                  [prefixIcon]="icons.envelope"
                  placeholder="you@example.com"
                  [required]="true"
                  [(ngModel)]="formData.email"
                  name="email"
                  [clearable]="true"
                  [error]="submitted && !isValidEmail(formData.email)"
                  [errorMessage]="submitted && !isValidEmail(formData.email) ? 'Valid email is required' : ''"
                ></app-form-input>

                <!-- Phone Input -->
                <app-form-input
                  label="Phone Number"
                  type="tel"
                  [prefixIcon]="icons.phone"
                  placeholder="(123) 456-7890"
                  [(ngModel)]="formData.phone"
                  name="phone"
                  [optional]="true"
                  [clearable]="true"
                ></app-form-input>

                <!-- Date Input -->
                <app-form-input
                  label="Date of Birth"
                  type="date"
                  [prefixIcon]="icons.calendar"
                  [(ngModel)]="formData.dateOfBirth"
                  name="dateOfBirth"
                  [optional]="true"
                ></app-form-input>

              </div>
            </section>

            <!-- Account Security Section -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-green-500">
                Account Security
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

                <!-- Password Input -->
                <app-form-input
                  label="Password"
                  type="password"
                  [prefixIcon]="icons.lock"
                  placeholder="Enter password"
                  [required]="true"
                  [(ngModel)]="formData.password"
                  name="password"
                  [maxlength]="50"
                  [showCharCount]="true"
                  helperText="At least 8 characters"
                  [error]="submitted && formData.password.length < 8"
                  [errorMessage]="submitted && formData.password.length < 8 ? 'Password must be at least 8 characters' : ''"
                ></app-form-input>

                <!-- Confirm Password -->
                <app-form-input
                  label="Confirm Password"
                  type="password"
                  [prefixIcon]="icons.lock"
                  placeholder="Confirm password"
                  [required]="true"
                  [(ngModel)]="formData.confirmPassword"
                  name="confirmPassword"
                  [error]="submitted && formData.password !== formData.confirmPassword"
                  [errorMessage]="submitted && formData.password !== formData.confirmPassword ? 'Passwords do not match' : ''"
                ></app-form-input>

              </div>
            </section>

            <!-- Address Information Section -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-purple-500">
                Address Information
              </h2>
              <div class="grid grid-cols-1 gap-6">

                <!-- Text Input with Different Sizes -->
                <app-form-input
                  label="Street Address"
                  type="text"
                  [prefixIcon]="icons.mapMarker"
                  placeholder="123 Main Street"
                  [(ngModel)]="formData.address"
                  name="address"
                  size="md"
                  [clearable]="true"
                ></app-form-input>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">

                  <!-- Native Select -->
                  <app-form-input
                    label="Country"
                    type="select"
                    [options]="countryOptions"
                    [(ngModel)]="formData.country"
                    name="country"
                    placeholder="Select country"
                    [required]="true"
                  ></app-form-input>

                  <!-- Custom Dropdown with Search -->
                  <app-form-input
                    label="State/Province"
                    type="dropdown"
                    [options]="stateOptions"
                    [(ngModel)]="formData.state"
                    name="state"
                    placeholder="Select state"
                    [searchable]="true"
                    [required]="true"
                  ></app-form-input>

                  <!-- Text Input Small Size -->
                  <app-form-input
                    label="ZIP Code"
                    type="text"
                    placeholder="12345"
                    [(ngModel)]="formData.zipCode"
                    name="zipCode"
                    size="sm"
                    [maxlength]="10"
                  ></app-form-input>

                </div>
              </div>
            </section>

            <!-- Professional Information Section -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-orange-500">
                Professional Information
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

                <!-- Outlined Variant -->
                <app-form-input
                  label="Company Name"
                  type="text"
                  [prefixIcon]="icons.building"
                  placeholder="Acme Corp"
                  [(ngModel)]="formData.company"
                  name="company"
                  variant="outlined"
                  [optional]="true"
                ></app-form-input>

                <!-- Filled Variant -->
                <app-form-input
                  label="Job Title"
                  type="text"
                  placeholder="Software Engineer"
                  [(ngModel)]="formData.jobTitle"
                  name="jobTitle"
                  variant="filled"
                  [optional]="true"
                ></app-form-input>

                <!-- Number Input with Min/Max -->
                <app-form-input
                  label="Years of Experience"
                  type="number"
                  placeholder="0"
                  [(ngModel)]="formData.experience"
                  name="experience"
                  [min]="0"
                  [max]="50"
                  [step]="1"
                  helperText="Enter a value between 0 and 50"
                ></app-form-input>

                <!-- Number Input with Prefix Icon -->
                <app-form-input
                  label="Expected Salary"
                  type="number"
                  [prefixIcon]="icons.dollarSign"
                  placeholder="50000"
                  [(ngModel)]="formData.salary"
                  name="salary"
                  [min]="0"
                  [step]="1000"
                  variant="outlined"
                ></app-form-input>

              </div>
            </section>

            <!-- Additional Information Section -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-pink-500">
                Additional Information
              </h2>

              <!-- Textarea -->
              <app-form-input
                label="Bio"
                type="textarea"
                placeholder="Tell us about yourself..."
                [(ngModel)]="formData.bio"
                name="bio"
                [rows]="5"
                [maxlength]="500"
                [showCharCount]="true"
                helperText="Share a brief description about yourself (max 500 characters)"
                [optional]="true"
              ></app-form-input>

              <!-- Dropdown with many options -->
              <div class="mt-6">
                <app-form-input
                  label="Preferred Programming Language"
                  type="dropdown"
                  [options]="languageOptions"
                  [(ngModel)]="formData.language"
                  name="language"
                  placeholder="Select a language"
                  [searchable]="true"
                  helperText="Choose your primary programming language"
                ></app-form-input>
              </div>

              <!-- Time Input -->
              <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <app-form-input
                  label="Preferred Contact Time"
                  type="time"
                  [(ngModel)]="formData.contactTime"
                  name="contactTime"
                  [optional]="true"
                ></app-form-input>

                <!-- URL Input -->
                <app-form-input
                  label="Portfolio Website"
                  type="url"
                  placeholder="https://yourwebsite.com"
                  [(ngModel)]="formData.website"
                  name="website"
                  [clearable]="true"
                  [optional]="true"
                ></app-form-input>
              </div>

            </section>

            <!-- Loading Example -->
            <section>
              <h2 class="text-2xl font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-indigo-500">
                Special States
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

                <!-- Loading State -->
                <app-form-input
                  label="Loading Example"
                  type="text"
                  placeholder="This field shows loading..."
                  [(ngModel)]="formData.loadingExample"
                  name="loadingExample"
                  [loading]="true"
                  [disabled]="true"
                ></app-form-input>

                <!-- Readonly State -->
                <app-form-input
                  label="Readonly Field"
                  type="text"
                  [(ngModel)]="formData.readonlyExample"
                  name="readonlyExample"
                  [readonly]="true"
                  helperText="This field is readonly"
                ></app-form-input>

              </div>
            </section>

            <!-- Submit Buttons -->
            <div class="flex items-center justify-between pt-6 border-t border-gray-200">
              <button
                type="button"
                (click)="resetForm()"
                class="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-colors duration-200"
              >
                Reset Form
              </button>

              <div class="flex gap-4">
                <button
                  type="button"
                  (click)="logFormData()"
                  class="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors duration-200"
                >
                  Log Data
                </button>
                <button
                  type="submit"
                  class="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  Submit Form
                </button>
              </div>
            </div>

          </form>
        </div>

        <!-- Form Data Display -->
        <div *ngIf="submitted && isFormValid()" class="mt-8 bg-green-50 border-2 border-green-500 rounded-2xl p-6">
          <h3 class="text-xl font-semibold text-green-800 mb-3">✓ Form Submitted Successfully!</h3>
          <p class="text-green-700">Check the console to see the submitted data.</p>
        </div>

      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DemoFormComponent {
  icons = {
    user: faUser,
    envelope: faEnvelope,
    lock: faLock,
    phone: faPhone,
    mapMarker: faMapMarkerAlt,
    building: faBuilding,
    calendar: faCalendar,
    dollarSign: faDollarSign
  };

  submitted = false;

  formData = {
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    password: '',
    confirmPassword: '',
    address: '',
    country: '',
    state: '',
    zipCode: '',
    company: '',
    jobTitle: '',
    experience: 0,
    salary: 0,
    bio: '',
    language: '',
    contactTime: '',
    website: '',
    loadingExample: 'Processing...',
    readonlyExample: 'This value cannot be changed'
  };

  countryOptions: SelectOption[] = [
    { value: 'us', label: 'United States' },
    { value: 'ca', label: 'Canada' },
    { value: 'uk', label: 'United Kingdom' },
    { value: 'au', label: 'Australia' },
    { value: 'de', label: 'Germany' },
    { value: 'fr', label: 'France' },
    { value: 'jp', label: 'Japan' },
    { value: 'in', label: 'India' }
  ];

  stateOptions: SelectOption[] = [
    { value: 'al', label: 'Alabama' },
    { value: 'ak', label: 'Alaska' },
    { value: 'az', label: 'Arizona' },
    { value: 'ar', label: 'Arkansas' },
    { value: 'ca', label: 'California' },
    { value: 'co', label: 'Colorado' },
    { value: 'ct', label: 'Connecticut' },
    { value: 'de', label: 'Delaware' },
    { value: 'fl', label: 'Florida' },
    { value: 'ga', label: 'Georgia' },
    { value: 'hi', label: 'Hawaii' },
    { value: 'id', label: 'Idaho' },
    { value: 'il', label: 'Illinois' },
    { value: 'in', label: 'Indiana' },
    { value: 'ia', label: 'Iowa' },
    { value: 'ks', label: 'Kansas' },
    { value: 'ky', label: 'Kentucky' },
    { value: 'ny', label: 'New York' },
    { value: 'tx', label: 'Texas' }
  ];

  languageOptions: SelectOption[] = [
    { value: 'js', label: 'JavaScript' },
    { value: 'ts', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'csharp', label: 'C#' },
    { value: 'cpp', label: 'C++' },
    { value: 'go', label: 'Go' },
    { value: 'rust', label: 'Rust' },
    { value: 'php', label: 'PHP' },
    { value: 'ruby', label: 'Ruby' },
    { value: 'swift', label: 'Swift' },
    { value: 'kotlin', label: 'Kotlin' }
  ];

  isValidEmail(email: string): boolean {
    if (!email) return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isFormValid(): boolean {
    return !!(
      this.formData.fullName &&
      this.isValidEmail(this.formData.email) &&
      this.formData.password.length >= 8 &&
      this.formData.password === this.formData.confirmPassword
    );
  }

  onSubmit(): void {
    this.submitted = true;

    if (this.isFormValid()) {
      console.log('Form submitted successfully!');
      console.log('Form Data:', this.formData);

      // Here you would typically send the data to your backend
     // alert('Form submitted successfully! Check console for details.');
    } else {
      console.log('Form has validation errors');
     // alert('Please fix the validation errors before submitting.');
    }
  }

  resetForm(): void {
    this.formData = {
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      password: '',
      confirmPassword: '',
      address: '',
      country: '',
      state: '',
      zipCode: '',
      company: '',
      jobTitle: '',
      experience: 0,
      salary: 0,
      bio: '',
      language: '',
      contactTime: '',
      website: '',
      loadingExample: 'Processing...',
      readonlyExample: 'This value cannot be changed'
    };
    this.submitted = false;
    console.log('Form reset');
  }

  logFormData(): void {
    console.log('Current Form Data:', this.formData);
  }
}
