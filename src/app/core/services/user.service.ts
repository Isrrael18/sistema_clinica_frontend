import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegisterUserRequest {
    email: string;
    password: string;
    nombres: string;
    apellidos: string;
    rolNombre: string;
}

export interface RegisterUserResponse {
    id: number;
    email: string;
    nombreCompleto: string;
    rol: string;
}

export interface RolDto {
    id: number;
    nombre: string;
    descripcion: string;
}

export interface UserDto {
    id: number;
    email: string;
    nombres: string;
    apellidos: string;
    rol: string;
    isActive: boolean;
}

export interface UpdateUserDto {
    nombres: string;
    apellidos: string;
    rol: string;
    password?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
    private readonly http = inject(HttpClient);
    private readonly authUrl = `${environment.apiUrl}/auth`;
    private readonly usersUrl = `${environment.apiUrl}/users`;

    getRoles(): Observable<RolDto[]> {
        return this.http.get<RolDto[]>(`${this.authUrl}/roles`);
    }

    registerUser(request: RegisterUserRequest): Observable<RegisterUserResponse> {
        return this.http.post<RegisterUserResponse>(`${this.authUrl}/register`, request);
    }

    getAll(): Observable<UserDto[]> {
        return this.http.get<UserDto[]>(this.usersUrl);
    }

    update(id: number, dto: UpdateUserDto): Observable<void> {
        return this.http.put<void>(`${this.usersUrl}/${id}`, dto);
    }

    toggleStatus(id: number): Observable<any> {
        return this.http.delete<any>(`${this.usersUrl}/${id}`);
    }
}
