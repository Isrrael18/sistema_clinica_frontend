import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

import { ProfesionalService, ProfesionalDto, TipoPersonalDto } from '../../core/services/profesional.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfesionalDialogComponent } from './profesional-dialog';

@Component({
    selector: 'app-profesionales',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatIconModule,
        MatFormFieldModule,
        MatInputModule,
        MatProgressSpinnerModule,
        MatSnackBarModule,
        MatTooltipModule,
        MatDialogModule
    ],
    templateUrl: './profesionales.html',
    styleUrls: ['./profesionales.css']
})
export class ProfesionalesComponent implements OnInit {
    private route = inject(ActivatedRoute);
    private profesionalService = inject(ProfesionalService);
    private authService = inject(AuthService);
    private snackBar = inject(MatSnackBar);
    private dialog = inject(MatDialog);

    loading = signal(false);
    profesionales = signal<ProfesionalDto[]>([]);
    tiposPersonal = signal<TipoPersonalDto[]>([]);

    searchTerm = '';
    private searchSubject = new Subject<string>();

    // Current tipo based on route or role
    currentTipoId = signal<number | null>(null);

    tipoNombre = computed(() => {
        const tipos = this.tiposPersonal();
        const id = this.currentTipoId();
        if (!id) return 'Todos';
        const tipo = tipos.find(t => t.id === id);
        return tipo?.nombre || 'Personal';
    });

    pageTitle = computed(() => {
        const nombre = this.tipoNombre();
        return nombre === 'Todos' ? 'Todos los Profesionales' : `Profesionales - ${nombre}`;
    });

    ngOnInit() {
        // Load tipos first
        this.profesionalService.getTiposPersonal().subscribe(tipos => {
            this.tiposPersonal.set(tipos);
            this.determineTipoFromRouteOrRole();
        });

        // Debounce search
        this.searchSubject.pipe(
            debounceTime(300),
            distinctUntilChanged()
        ).subscribe(term => {
            this.loadProfesionales(term);
        });
    }

    determineTipoFromRouteOrRole() {
        const tipos = this.tiposPersonal();

        // Extract tipo from URL path, e.g. /gestion/medicos -> medicos
        const urlSegments = this.route.snapshot.url;
        const routePathFromParent = this.route.snapshot.routeConfig?.path || '';

        // Map route path to TipoPersonal name
        const pathToTipoMap: Record<string, string> = {
            'medicos': 'Medico',
            'enfermeros': 'Enfermero',
            'imagenes': 'Imagenes',
            'laboratorio': 'Laboratorio',
            'nutricion': 'Nutricion',
            'terapia': 'Terapia'
        };

        const tipoName = pathToTipoMap[routePathFromParent];

        if (tipoName) {
            const tipo = tipos.find(t => t.nombre.toLowerCase() === tipoName.toLowerCase());
            if (tipo) {
                this.currentTipoId.set(tipo.id);
                this.loadProfesionales();
                return;
            }
        }

        // Fallback: determine from user role
        const user = this.authService.currentUser;
        if (user?.primaryRole === 'Admin') {
            // Admin sees all - no filter if no specific route
            this.currentTipoId.set(null);
        } else {
            // Extract tipo from role like "User-Medicos" -> "Medico"
            const roleName = user?.primaryRole || '';
            const roleToTipo = roleName.replace('User-', '').slice(0, -1); // User-Medicos -> Medico
            const tipo = tipos.find(t => t.nombre.toLowerCase() === roleToTipo.toLowerCase());
            this.currentTipoId.set(tipo?.id || null);
        }

        this.loadProfesionales();
    }

    loadProfesionales(search?: string) {
        this.loading.set(true);
        const tipoId = this.currentTipoId() || undefined;

        this.profesionalService.getAll(tipoId, search || undefined).subscribe({
            next: (data) => {
                this.profesionales.set(data);
                this.loading.set(false);
            },
            error: () => {
                this.snackBar.open('Error cargando profesionales', 'Cerrar', { duration: 3000 });
                this.loading.set(false);
            }
        });
    }

    onSearch(term: string) {
        this.searchSubject.next(term);
    }

    getInitials(p: ProfesionalDto): string {
        const first = p.nombres?.charAt(0) || '';
        const last = p.apellidos?.charAt(0) || '';
        return (first + last).toUpperCase();
    }

    openCreateDialog() {
        const dialogRef = this.dialog.open(ProfesionalDialogComponent, {
            width: '500px',
            data: {
                tipoPersonalId: this.currentTipoId(),
                tiposPersonal: this.tiposPersonal(),
                isAdmin: this.authService.isAdmin()
            }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.profesionalService.create(result).subscribe({
                    next: () => {
                        this.snackBar.open('Profesional creado correctamente', 'OK', { duration: 3000 });
                        this.loadProfesionales();
                    },
                    error: (err) => {
                        const msg = err.error?.detail || 'Error al crear profesional';
                        this.snackBar.open(msg, 'Cerrar', { duration: 4000 });
                    }
                });
            }
        });
    }

    openEditDialog(profesional: ProfesionalDto) {
        const dialogRef = this.dialog.open(ProfesionalDialogComponent, {
            width: '500px',
            data: {
                profesional,
                tipoPersonalId: this.currentTipoId(),
                tiposPersonal: this.tiposPersonal(),
                isAdmin: this.authService.isAdmin()
            }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.profesionalService.update(profesional.id, result).subscribe({
                    next: () => {
                        this.snackBar.open('Profesional actualizado', 'OK', { duration: 3000 });
                        this.loadProfesionales();
                    },
                    error: (err) => {
                        const msg = err.error?.detail || 'Error al actualizar';
                        this.snackBar.open(msg, 'Cerrar', { duration: 4000 });
                    }
                });
            }
        });
    }

    confirmDelete(profesional: ProfesionalDto) {
        if (confirm(`¿Eliminar a ${profesional.nombres} ${profesional.apellidos}?`)) {
            this.profesionalService.delete(profesional.id).subscribe({
                next: () => {
                    this.snackBar.open('Profesional eliminado', 'OK', { duration: 3000 });
                    this.loadProfesionales();
                },
                error: () => {
                    this.snackBar.open('Error al eliminar', 'Cerrar', { duration: 4000 });
                }
            });
        }
    }
}
