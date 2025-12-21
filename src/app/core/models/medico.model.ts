// Matches API MedicoDto
export interface Medico {
  id: number;
  nombres: string;
  apellidos: string;
  dni: string;
  cmp: string;
  email: string;
  telefono?: string;
  estado: boolean;
  especialidades: { id: number; nombre: string }[];
}

// For creating new medicos
export interface MedicoCreate {
  nombres: string;
  apellidos: string;
  dni: string;
  cmp: string;
  email: string;
  telefono?: string;
  especialidadesIds: number[];
}

// For updating medicos
export interface MedicoUpdate {
  nombres?: string;
  apellidos?: string;
  dni?: string;
  cmp?: string;
  telefono?: string;
  email?: string;
  estado: boolean;
  especialidadesIds: number[];
}

// Helper for display
export function getNombreCompleto(medico: Medico): string {
  return `${medico.nombres} ${medico.apellidos}`;
}
