import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AsistenciaDto {
    id: number;
    personaId: number;
    fecha: string;
    horaIngreso: string | null;
    horaSalida: string | null;
    observaciones: string | null;
    esDescanso: boolean;
    diaSemana: string;
}

export interface AsistenciaMensualDto {
    personaId: number;
    nombreCompleto: string;
    tipoPersonal: string;
    numeroColegiatura: string;
    tipoColegiatura: string;
    anio: number;
    mes: number;
    nombreMes: string;
    diasEnMes: number;
    asistencias: AsistenciaDto[];
    diasRegistrados: number;
    diasDescanso: number;
    horasTotales: number;
}

export interface AsistenciaDiaDto {
    id?: number;
    fecha: string;
    horaIngreso: string | null;
    horaSalida: string | null;
    observaciones: string | null;
    esDescanso: boolean;
}

export interface PersonaAsistenciaRowDto {
    personaId: number;
    nombreCompleto: string;
    tipoDocumento: string;
    numDocumento: string;
    numeroColegiatura: string;
    tipoColegiatura: string;
    tipoPersonal: string;
    especialidad: string | null;
    servicio: string | null;

    // Datos de IPRESS
    ipressCodigoUnico: string | null;
    ipressNombre: string | null;
    ipressRed: string | null;

    dias: { [key: number]: AsistenciaDiaDto };
}

export interface AsistenciaGridDto {
    anio: number;
    mes: number;
    nombreMes: string;
    diasEnMes: number;
    personal: PersonaAsistenciaRowDto[];
}

export interface AsistenciaCreateDto {
    personaId: number;
    fecha: string;
    horaIngreso: string | null;
    horaSalida: string | null;
    observaciones: string | null;
    esDescanso: boolean;
}

@Injectable({ providedIn: 'root' })
export class AsistenciaService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = `${environment.apiUrl}/asistencia`;

    getAsistenciaMensual(personaId: number, anio: number, mes: number): Observable<AsistenciaMensualDto> {
        return this.http.get<AsistenciaMensualDto>(`${this.baseUrl}/${personaId}/mes/${anio}/${mes}`);
    }

    getGrid(anio: number, mes: number, tipoPersonalId?: number, search?: string): Observable<AsistenciaGridDto> {
        let url = `${this.baseUrl}/grid/${anio}/${mes}`;
        const params: string[] = [];
        if (tipoPersonalId) params.push(`tipoPersonalId=${tipoPersonalId}`);
        if (search) params.push(`search=${encodeURIComponent(search)}`);
        if (params.length > 0) url += '?' + params.join('&');
        return this.http.get<AsistenciaGridDto>(url);
    }

    upsertAsistencia(dto: AsistenciaCreateDto): Observable<AsistenciaDto> {
        return this.http.post<AsistenciaDto>(this.baseUrl, dto);
    }

    deleteAsistencia(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }
}
