export interface Rol {
    id: number;
    nombre: string;
    descripcion?: string;
}

export interface Permiso {
    id: number;
    codigo: string;
    modulo: string;
    accion: string;
    descripcion?: string;
}

export interface PermisosUsuario {
    permisosDirectos: Permiso[];
    permisosDeRoles: Permiso[];
    todosPermisos: string[]; // Códigos únicos
}

export interface AsignarRolDto {
    personaId: number;
    rolId: number;
}

export interface AsignarPermisoDto {
    personaId: number;
    permisoId: number;
    esDirecto: boolean;
}
