import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TipoPersonalDto {
    id: number;
    nombre: string;
    descripcion: string;
    tipoColegiatura: string;
}

export interface ProfesionalDto {
    id: number;
    nombres: string;
    apellidos: string;
    tipoDocumento: string;
    numDocumento: string;
    email: string;
    telefono: string;
    numeroColegiatura: string;
    tipoColegiatura: string;
    profesion: string;
    tipoPersonalId: number;
    tipoPersonalNombre: string;
    servicioId: number;
    servicioNombre: string;
    ipressId: number;
    ipressNombre: string;
}

export interface ProfesionalCreateDto {
    nombres: string;
    apellidos: string;
    tipoDocumento: string;
    numDocumento: string;
    email?: string;
    telefono?: string;
    numeroColegiatura: string;
    profesion?: string;
    tipoPersonalId: number;
    servicioId?: number;
    ipressId?: number;
    especialidadesIds?: number[];
}

export interface ProfesionalUpdateDto {
    nombres?: string;
    apellidos?: string;
    email?: string;
    telefono?: string;
    numeroColegiatura?: string;
    profesion?: string;
    servicioId?: number;
    ipressId?: number;
    especialidadesIds?: number[];
}

export interface ServicioDto {
    id: number;
    nombre: string;
}

export interface EspecialidadDto {
    id: number;
    nombre: string;
}

@Injectable({ providedIn: 'root' })
export class ProfesionalService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/personal-salud`;

    getTiposPersonal(): Observable<TipoPersonalDto[]> {
        return this.http.get<TipoPersonalDto[]>(`${this.baseUrl}/tipos-personal`);
    }

    getServicios(): Observable<ServicioDto[]> {
        return this.http.get<ServicioDto[]>(`${this.baseUrl}/servicios`);
    }

    getEspecialidades(): Observable<EspecialidadDto[]> {
        return this.http.get<EspecialidadDto[]>(`${this.baseUrl}/especialidades`);
    }

    getAll(tipoPersonalId?: number, search?: string): Observable<ProfesionalDto[]> {
        let url = this.baseUrl;
        const params: string[] = [];
        if (tipoPersonalId) params.push(`tipoPersonalId=${tipoPersonalId}`);
        if (search) params.push(`search=${encodeURIComponent(search)}`);
        if (params.length) url += '?' + params.join('&');
        return this.http.get<ProfesionalDto[]>(url);
    }

    getById(id: number): Observable<ProfesionalDto> {
        return this.http.get<ProfesionalDto>(`${this.baseUrl}/${id}`);
    }

    create(dto: ProfesionalCreateDto): Observable<ProfesionalDto> {
        return this.http.post<ProfesionalDto>(this.baseUrl, dto);
    }

    update(id: number, dto: ProfesionalUpdateDto): Observable<ProfesionalDto> {
        return this.http.put<ProfesionalDto>(`${this.baseUrl}/${id}`, dto);
    }

    delete(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }

    toggleStatus(id: number): Observable<ProfesionalDto> {
        return this.http.patch<ProfesionalDto>(`${this.baseUrl}/${id}/toggle-status`, {});
    }
}
