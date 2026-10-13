import { API_BASE_URL } from '../api.config';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardData {
  pacientes: number;
  citasHoy: number;
  tratamientos: number;
  usuarios: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = `${API_BASE_URL}/dashboard`;

  constructor(private http: HttpClient) {}

  obtenerDatos(): Observable<DashboardData> {
    return this.http.get<DashboardData>(this.apiUrl);
  }
}