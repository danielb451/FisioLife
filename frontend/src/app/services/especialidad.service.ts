import { API_BASE_URL } from '../api.config';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Especialidad {
  id?: number;
  nombre: string;
  descripcion?: string;
  estado?: number;
  creado_en?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EspecialidadesService {
  private apiUrl = `${API_BASE_URL}/especialidades`;

  constructor(private http: HttpClient) {}

  obtenerEspecialidades(): Observable<Especialidad[]> {
    return this.http.get<Especialidad[]>(this.apiUrl);
  }

  crearEspecialidad(especialidad: Especialidad): Observable<any> {
    return this.http.post(this.apiUrl, especialidad);
  }

  actualizarEspecialidad(id: number, especialidad: Especialidad): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, especialidad);
  }

  eliminarEspecialidad(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}