import { Component, Inject, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { UserService, RolDto, UserDto } from '../../../core/services/user.service';

@Component({
    selector: 'app-user-dialog',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatSelectModule,
        MatIconModule
    ],
    templateUrl: './user-dialog.html',
    styles: [`
        .dialog-container {
            padding: 24px;
        }
        form {
            display: flex;
            flex-direction: column;
            gap: 20px;
        }
        .actions {
            display: flex;
            justify-content: flex-end;
            gap: 16px;
            margin-top: 24px;
        }
        mat-form-field {
            width: 100%;
        }
    `]
})
export class UserDialogComponent {
    private fb = inject(FormBuilder);
    private userService = inject(UserService);
    private dialogRef = inject(MatDialogRef<UserDialogComponent>);

    isEdit = false;
    roles = signal<RolDto[]>([]);
    hidePassword = true;

    form = this.fb.group({
        nombres: ['', Validators.required],
        apellidos: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        password: [''], // Required only for create
        rolNombre: ['', Validators.required]
    });

    constructor(@Inject(MAT_DIALOG_DATA) public data: UserDto | null) {
        if (data) {
            this.isEdit = true;
            this.form.patchValue({
                nombres: data.nombres,
                apellidos: data.apellidos,
                email: data.email,
                rolNombre: data.rol
            });
            this.form.controls['email'].disable(); // Email cannot be changed usually
        } else {
            this.form.controls['password'].addValidators([Validators.required, Validators.minLength(6)]);
        }

        this.loadRoles();
    }

    loadRoles() {
        this.userService.getRoles().subscribe(roles => this.roles.set(roles));
    }

    save() {
        if (this.form.invalid) return;

        const value = this.form.getRawValue();
        this.dialogRef.close(value);
    }

    close() {
        this.dialogRef.close();
    }
}
