  import { CommonModule } from '@angular/common';
  import { Component } from '@angular/core';
  import { FormsModule } from '@angular/forms';


  interface UploadedFile {
  name: string;
    size: number;   // in KB
    base64: string; // stored internally
    isImage: boolean;
  }

  @Component({
    selector: 'app-upload',
    standalone: true,
    imports: [FormsModule, CommonModule],
    templateUrl: './upload.component.html',
  })
  export class UploadComponent {

    fileMessage = 'Drag & Drop or Choose Files';

    isActive = false;

    // ✅ Store uploaded files as Base64
    filesBase64: UploadedFile[] = [];

    // --- File selection (click / browse)
    onFileSelected(event: Event): void {
      const input = event.target as HTMLInputElement;
      if (!input.files) return;
      this.handleFiles(input.files);
    }

    // --- Handle files dropped into the area
    onDrop(event: DragEvent): void {
      event.preventDefault();
      this.isActive = false;
      if (event.dataTransfer?.files) {
        this.handleFiles(event.dataTransfer.files);
      }
    }

    // --- Common function for both select & drop
  private handleFiles(fileList: FileList): void {
    const files = Array.from(fileList);

    if (files.length === 1) {
      this.fileMessage = files[0].name;
    } else {
      this.fileMessage = `${files.length} files selected`;
    }

    files.forEach(file => {
      if (file.size > 10 * 1024 * 1024) {
       // alert(`${file.name} exceeds 10MB limit`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result as string;

        this.filesBase64.push({
          name: file.name,
          size: Math.round(file.size / 1024),
          base64: base64String,
          isImage: file.type.startsWith('image/')
        });
      };
      reader.readAsDataURL(file);
    });

  }

    // --- Drag Enter
    onDragEnter(event: DragEvent): void {
      event.preventDefault();
      this.isActive = true;
    }

    // --- Drag Leave
    onDragLeave(event: DragEvent): void {
      event.preventDefault();
      this.isActive = false;
    }


    onFocus(event: FocusEvent): void {
      this.isActive = true;
    }

    onBlur(event: FocusEvent): void {
      this.isActive = false;
    }

  }
