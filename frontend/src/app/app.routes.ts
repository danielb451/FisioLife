import { ConsultasPacientesComponent } from './pages/consultas-pacientes/consultas-pacientes';
import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { PacientesComponent } from './pages/pacientes/pacientes';
import { CitasComponent } from './pages/citas/citas';
import { FisioterapeutasComponent } from './pages/fisioterapeutas/fisioterapeutas';
import { TratamientosComponent } from './pages/tratamientos/tratamientos';
import { EvolucionesComponent } from './pages/evoluciones/evoluciones';
import { EspecialidadesComponent } from './pages/especialidades/especialidades';
import { AsistenteIaComponent } from './pages/asistente-ia/asistente-ia';
import { authGuard } from './guards/auth-guard';
import { ShellComponent } from './layout/shell';

const clinicalRoutes: Routes = [
  { path: 'consultas-pacientes', component: ConsultasPacientesComponent, canActivate: [authGuard] },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard]
  },
  {
    path: 'pacientes',
    component: PacientesComponent,
    canActivate: [authGuard]
  },
  {
    path: 'citas',
    component: CitasComponent,
    canActivate: [authGuard]
  },
  {
    path: 'fisioterapeutas',
    component: FisioterapeutasComponent,
    canActivate: [authGuard]
  },
  {
    path: 'tratamientos',
    component: TratamientosComponent,
    canActivate: [authGuard]
  },
  {
    path: 'evoluciones',
    component: EvolucionesComponent,
    canActivate: [authGuard]
  },
  {
    path: 'especialidades',
    component: EspecialidadesComponent,
    canActivate: [authGuard]
  },
  {
    path: 'asistente-ia',
    component: AsistenteIaComponent,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];

export const routes: Routes = [
  {path:'login',component:LoginComponent},
  {path:'',component:ShellComponent,canActivate:[authGuard],children:[
    {path:'',redirectTo:'dashboard',pathMatch:'full'},
    ...clinicalRoutes.filter(r=>r.path!=='' && r.path!=='login' && r.path!=='**')
  ]},
  {path:'**',redirectTo:'dashboard'}
];
