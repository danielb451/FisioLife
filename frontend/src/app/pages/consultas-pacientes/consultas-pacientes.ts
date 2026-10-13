import { PacientesService, Paciente } from '../../services/pacientes.service';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-consultas-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './consultas-pacientes.html',
  styleUrl: './consultas-pacientes.css'
})
export class ConsultasPacientesComponent implements OnInit {
  busqueda = '';

  pacientes: Paciente[] = [];
  error = '';
  cargando = true;
  constructor(private servicio: PacientesService, private cdr: ChangeDetectorRef) {}
  ngOnInit(): void {
    this.servicio.listar().subscribe({
      next: data => { this.pacientes = data; this.cargando = false; this.cdr.detectChanges(); },
      error: () => { this.error = 'No se pudieron cargar los pacientes'; this.cargando = false; this.cdr.detectChanges(); }
    });
  }

  get pacientesFiltrados() {
    const texto = this.busqueda.toLowerCase().trim();

    if (!texto) {
      return this.pacientes;
    }

    return this.pacientes.filter((paciente) =>
      `${paciente.nombre} ${paciente.apellido} ${paciente.ci} ${paciente.telefono}`
        .toLowerCase()
        .includes(texto)
    );
  }
}