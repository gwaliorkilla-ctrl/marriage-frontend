import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Location } from '@angular/common';
import { LayoutService } from '../../core/service/layoutService';
import { AuthService } from '../../core/service/authService';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  layoutService = inject(LayoutService);
  authService = inject(AuthService);
  private location = inject(Location);
  private router = inject(Router);

  toggle(){
    this.layoutService.toggleSidebar();
  }

  goBack(): void {
    this.location.back();
  }
  navigateToHome(){
    this.router.navigate(['/home']);
  }
}