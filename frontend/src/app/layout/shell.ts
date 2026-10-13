import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../services/auth.service';

@Component({
  selector:'app-shell', standalone:true,
  imports:[CommonModule,RouterLink,RouterLinkActive,RouterOutlet],
  templateUrl:'./shell.html', styleUrl:'./shell.css'
})
export class ShellComponent {
  private auth=inject(AuthService);
  private router=inject(Router);
  usuario=this.auth.obtenerUsuario();
  menuOpen=signal(false);
  links=[
    {path:'/dashboard',label:'Resumen',icon:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'},
    {path:'/pacientes',label:'Pacientes',icon:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87'},
    {path:'/citas',label:'Citas',icon:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M16 3v4 M8 3v4 M3 11h18'},
    {path:'/fisioterapeutas',label:'Fisioterapeutas',icon:'M20 21v-2a7 7 0 0 0-14 0v2 M13 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 10h6 M5 7v6'},
    {path:'/tratamientos',label:'Tratamientos',icon:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 12h8 M8 16h5'},
    {path:'/evoluciones',label:'Evoluciones',icon:'M3 3v18h18 M6 15l4-5 4 3 6-7'},
    {path:'/especialidades',label:'Especialidades',icon:'M12 3l9 5v8l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v8'},
    {path:'/asistente-ia',label:'Asistente IA',icon:'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z'}
  ];
  constructor(){this.router.events.pipe(takeUntilDestroyed()).subscribe(e=>{if(e instanceof NavigationEnd)this.menuOpen.set(false);});}
  salir(){this.auth.cerrarSesion();this.router.navigate(['/login']);}
}
