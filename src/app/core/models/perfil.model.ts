// Matches API UserProfileDto
export interface Perfil {
  id: string;
  email: string;
  role: string;
  personaId?: number;
  nombreCompleto?: string;
  telefono?: string;
}

// For updating profile
export interface UpdateProfileDto {
  email?: string;
  telefono?: string;
}

// For changing password
export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
