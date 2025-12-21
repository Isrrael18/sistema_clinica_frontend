// Matches API HorarioDto
export interface Horario {
  id: number;
  personaId: number;
  personaNombre?: string;
  fecha: string;        // ISO date string
  horaInicio: string;   // TimeSpan as string "HH:mm:ss"
  horaFin: string; 
  estado?: string;
}

// For creating new horarios
export interface HorarioCreate {
  personaId: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado?: string;
  registradoPorId: number;
}

// For updating horarios
export interface HorarioUpdate {
  horaInicio: string;
  horaFin: string;
  estado?: string;
}
