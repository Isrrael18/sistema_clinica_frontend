import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { UserService, UserDto, UpdateUserDto, RegisterUserRequest } from '../../../core/services/user.service';
import { UserDialogComponent } from './user-dialog';
import { filter, switchMap, finalize } from 'rxjs/operators';
import { getRoleIcon } from '../../../core/models/user.model';

@Component({
    selector: 'app-users',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatIconModule,
        MatTableModule,
        MatDialogModule,
        MatSnackBarModule,
        MatTooltipModule,
        MatChipsModule
    ],
    templateUrl: './users.html',
    styleUrls: ['./users.css']
})
export class UsersComponent {
    private userService = inject(UserService);
    private dialog = inject(MatDialog);
    private snackBar = inject(MatSnackBar);

    users = signal<UserDto[]>([]);
    displayedColumns: string[] = ['name', 'email', 'rol', 'status', 'actions'];
    loading = signal(false);

    constructor() {
        this.loadUsers();
    }

    loadUsers() {
        this.loading.set(true);
        this.userService.getAll().pipe(
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: (data) => this.users.set(data),
            error: () => this.showError('Error al cargar usuarios')
        });
    }

    getRoleIcon(role: string): string {
        return getRoleIcon(role as any);
    }

    openDialog(user?: UserDto) {
        const ref = this.dialog.open(UserDialogComponent, {
            width: '500px',
            data: user || null
        });

        ref.afterClosed().pipe(
            filter(result => !!result),
            switchMap(result => {
                this.loading.set(true);
                if (user) {
                    // Update
                    const updateDto: UpdateUserDto = {
                        nombres: result.nombres,
                        apellidos: result.apellidos,
                        rol: result.rolNombre, // Dialog return 'rolNombre' form control name
                        password: result.password || null
                    };
                    return this.userService.update(user.id, updateDto);
                } else {
                    // Create
                    const createDto: RegisterUserRequest = {
                        nombres: result.nombres,
                        apellidos: result.apellidos,
                        email: result.email,
                        password: result.password,
                        rolNombre: result.rolNombre
                    };
                    return this.userService.registerUser(createDto);
                }
            }),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: () => {
                this.showSuccess(user ? 'Usuario actualizado' : 'Usuario creado');
                this.loadUsers();
            },
            error: (err) => this.showError(err.error || 'Error en la operación')
        });
    }

    toggleStatus(user: UserDto) {
        if (!confirm(`¿Estás seguro de ${user.isActive ? 'desactivar' : 'activar'} a este usuario?`)) return;

        this.userService.toggleStatus(user.id).subscribe({
            next: () => {
                this.showSuccess(`Usuario ${user.isActive ? 'desactivado' : 'activado'}`);
                this.loadUsers();
            },
            error: () => this.showError('Error al cambiar estado')
        });
    }

    private showSuccess(msg: string) {
        this.snackBar.open(msg, 'Cerrar', { duration: 3000, panelClass: 'success-snackbar' });
    }

    private showError(msg: string) {
        this.snackBar.open(msg, 'Cerrar', { duration: 3000, panelClass: 'error-snackbar' });
    }
}
