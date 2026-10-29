import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {LayoutService} from '../../core/service/layoutService';
import { AuthService } from '../../core/service/authService';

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
  toggle(){
    this.layoutService.toggleSidebar();
  }
}