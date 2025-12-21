// Tipos de usuario (quienes gestionan el sistema)
export type UserRole =
  | 'Admin'
  | 'User-Medicos'
  | 'User-Enfermeros'
  | 'User-Imagenes'
  | 'User-Laboratorio'
  | 'User-Nutricion'
  | 'User-Terapia';

export interface LoginResponse {
  token: string;
  userName: string;
  roles: string[];
  expiresAtUtc: string;
}

export interface User {
  id: string;
  email: string;
  nombre: string;
  primaryRole: UserRole;
  roles: string[];
  personaId?: number;
}

export interface TokenPayload {
  nameid: string;
  email: string;
  PersonaId?: string;
  role: string | string[];
  exp: number;
}

// Helper para determinar el rol primario
export function getPrimaryRole(roles: string[]): UserRole {
  const rolesLower = roles.map(r => r.toLowerCase());

  // Prioridad de roles
  if (rolesLower.includes('admin') || rolesLower.includes('administrador')) {
    return 'Admin';
  }
  if (rolesLower.includes('user-medicos')) return 'User-Medicos';
  if (rolesLower.includes('user-enfermeros')) return 'User-Enfermeros';
  if (rolesLower.includes('user-imagenes')) return 'User-Imagenes';
  if (rolesLower.includes('user-laboratorio')) return 'User-Laboratorio';
  if (rolesLower.includes('user-nutricion')) return 'User-Nutricion';
  if (rolesLower.includes('user-terapia')) return 'User-Terapia';

  // Default
  return 'User-Medicos';
}

// Helper para obtener el nombre de visualización del rol
export function getRoleDisplayName(role: UserRole): string {
  const names: Record<UserRole, string> = {
    'Admin': 'Administrador',
    'User-Medicos': 'Médicos',
    'User-Enfermeros': 'Enfermeros',
    'User-Imagenes': 'Imágenes',
    'User-Laboratorio': 'Laboratorio',
    'User-Nutricion': 'Nutrición',
    'User-Terapia': 'Terapia'
  };
  return names[role] || role;
}

// Helper para obtener el ícono del rol
export function getRoleIcon(role: UserRole): string {
  const icons: Record<UserRole, string> = {
    'Admin': 'admin_panel_settings',
    'User-Medicos': 'medical_services',
    'User-Enfermeros': 'vaccines',
    'User-Imagenes': 'radiology',
    'User-Laboratorio': 'science',
    'User-Nutricion': 'restaurant',
    'User-Terapia': 'self_improvement'
  };
  return icons[role] || 'person';
}
