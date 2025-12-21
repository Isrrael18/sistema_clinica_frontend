import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { ProfesionalDto, ProfesionalCreateDto, TipoPersonalDto } from '../../core/services/profesional.service';

export interface ProfesionalDialogData {
    profesional?: ProfesionalDto;
    tipoPersonalId: number | null;
    tiposPersonal: TipoPersonalDto[];
    isAdmin: boolean;
}

@Component({
    selector: 'app-profesional-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule,
        MatIconModule
    ],
    template: `
    <h2 mat-dialog-title>{{ data.profesional ? 'Editar' : 'Nuevo' }} Profesional</h2>
    
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Nombres</mat-label>
            <input matInput formControlName="nombres" placeholder="Ej: Juan Carlos">
          </mat-form-field>
          
          <mat-form-field appearance="outline">
            <mat-label>Apellidos</mat-label>
            <input matInput formControlName="apellidos" placeholder="Ej: Pérez García">
          </mat-form-field>
        </div>
        
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Tipo Documento</mat-label>
            <mat-select formControlName="tipoDocumento">
              <mat-option value="DNI">DNI</mat-option>
              <mat-option value="CE">Carnet Extranjería</mat-option>
              <mat-option value="PASSPORT">Pasaporte</mat-option>
            </mat-select>
          </mat-form-field>
          
          <mat-form-field appearance="outline">
            <mat-label>Número Documento</mat-label>
            <input matInput formControlName="numDocumento" placeholder="Ej: 12345678">
          </mat-form-field>
        </div>
        
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Número Colegiatura</mat-label>
            <input matInput formControlName="numeroColegiatura" placeholder="Ej: 069321">
          </mat-form-field>
          
          <!-- Selector si es Admin y no hay tipo forzado -->
          <mat-form-field appearance="outline" *ngIf="data.isAdmin || !data.tipoPersonalId; else fixedTipo">
            <mat-label>Tipo Personal</mat-label>
            <mat-select formControlName="tipoPersonalId">
              <mat-option *ngFor="let t of data.tiposPersonal" [value]="t.id">
                {{ t.nombre }}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <!-- Campo bloqueado si el tipo está forzado (por rol o ruta) -->
          <ng-template #fixedTipo>
             <mat-form-field appearance="outline">
                <mat-label>Tipo Personal</mat-label>
                <input matInput [value]="getTipoNombre(data.tipoPersonalId)" disabled>
             </mat-form-field>
          </ng-template>
        </div>
        
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Profesión</mat-label>
          <input matInput formControlName="profesion" placeholder="Ej: Médico Cirujano">
        </mat-form-field>
        
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput formControlName="email" type="email" placeholder="correo@ejemplo.com">
          </mat-form-field>
          
          <mat-form-field appearance="outline">
            <mat-label>Teléfono</mat-label>
            <input matInput formControlName="telefono" placeholder="999888777">
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-raised-button color="primary" [disabled]="form.invalid" (click)="save()">
        {{ data.profesional ? 'Guardar Cambios' : 'Crear Profesional' }}
      </button>
    </mat-dialog-actions>
  `,
    styles: [`
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
      width: 100%;
    }
    .form-row {
      display: flex;
      gap: 20px;
    }
    .form-row mat-form-field {
      flex: 1;
    }
    .full-width {
      width: 100%;
    }
    @media (max-width: 500px) {
      .dialog-form { min-width: auto; }
      .form-row { flex-direction: column; gap: 0; }
    }
  `]
})
export class ProfesionalDialogComponent {
    private fb = inject(FormBuilder);
    private dialogRef = inject(MatDialogRef<ProfesionalDialogComponent>);
    data = inject<ProfesionalDialogData>(MAT_DIALOG_DATA);

    form = this.fb.group({
        nombres: [this.data.profesional?.nombres || '', Validators.required],
        apellidos: [this.data.profesional?.apellidos || '', Validators.required],
        tipoDocumento: [this.data.profesional?.tipoDocumento || 'DNI', Validators.required],
        numDocumento: [this.data.profesional?.numDocumento || '', Validators.required],
        numeroColegiatura: [this.data.profesional?.numeroColegiatura || '', Validators.required],
        profesion: [this.data.profesional?.profesion || ''],
        email: [this.data.profesional?.email || ''],
        telefono: [this.data.profesional?.telefono || ''],
        tipoPersonalId: [this.data.profesional?.tipoPersonalId || this.data.tipoPersonalId]
    });

    getTipoNombre(id: number | null): string {
        if (!id) return '';
        return this.data.tiposPersonal.find(t => t.id === id)?.nombre || 'Desconocido';
    }

    save() {
        if (this.form.invalid) return;

        const value = this.form.getRawValue();

        // Ensure tipoPersonalId is set
        if (!value.tipoPersonalId && this.data.tipoPersonalId) {
            value.tipoPersonalId = this.data.tipoPersonalId;
        }

        this.dialogRef.close(value);
    }
}
