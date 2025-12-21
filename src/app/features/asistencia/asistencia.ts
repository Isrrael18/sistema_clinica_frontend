import { Component, inject, signal, computed, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatChipsModule } from '@angular/material/chips';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ScrollingModule } from '@angular/cdk/scrolling';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';

import { ProfesionalDialogComponent } from '../profesionales/profesional-dialog';

import { AsistenciaService, AsistenciaGridDto, PersonaAsistenciaRowDto, AsistenciaDiaDto } from '../../core/services/asistencia.service';
import { ProfesionalService, TipoPersonalDto } from '../../core/services/profesional.service';
import { AuthService } from '../../core/services/auth.service';

declare var webkitSpeechRecognition: any;

@Component({
    selector: 'app-asistencia',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        MatSelectModule,
        MatFormFieldModule,
        MatInputModule,
        MatProgressSpinnerModule,
        MatSnackBarModule,
        MatTooltipModule,
        MatDialogModule,
        MatChipsModule,
        MatAutocompleteModule,
        MatCheckboxModule,
        ScrollingModule
    ],
    templateUrl: './asistencia.html',
    styleUrls: ['./asistencia.css']
})
export class AsistenciaComponent implements OnInit, OnDestroy {
    private route = inject(ActivatedRoute);
    private asistenciaService = inject(AsistenciaService);
    private profesionalService = inject(ProfesionalService);
    private authService = inject(AuthService);
    private snackBar = inject(MatSnackBar);
    private dialog = inject(MatDialog);

    // State
    loading = signal(false);
    gridData = signal<AsistenciaGridDto | null>(null);
    tiposPersonal = signal<TipoPersonalDto[]>([]);
    currentTipoId = signal<number | undefined>(undefined);

    // Date selection
    currentDate = new Date();
    selectedYear = signal(this.currentDate.getFullYear());
    selectedMonth = signal(this.currentDate.getMonth() + 1);

    // Editing state
    editingCell = signal<{ personaId: number; day: number } | null>(null);
    editingValue = signal<{ id?: number; ingreso: string; salida: string }>({ ingreso: '', salida: '' });

    // Voice recognition
    voiceActive = signal(false);
    voiceText = signal('');
    private recognition: any = null;

    // Current tipo name for display
    tipoNombre = computed(() => {
        const tipos = this.tiposPersonal();
        const id = this.currentTipoId();
        if (!id) return 'Todos';
        return tipos.find(t => t.id === id)?.nombre || 'Personal';
    });

    // Computed
    monthName = computed(() => {
        const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        return months[this.selectedMonth() - 1];
    });

    daysInMonth = computed(() => {
        return new Date(this.selectedYear(), this.selectedMonth(), 0).getDate();
    });

    daysArray = computed(() => {
        return Array.from({ length: this.daysInMonth() }, (_, i) => i + 1);
    });

    years = computed(() => {
        const current = new Date().getFullYear();
        return [current - 1, current, current + 1];
    });

    months = [
        { value: 1, label: 'Enero' },
        { value: 2, label: 'Febrero' },
        { value: 3, label: 'Marzo' },
        { value: 4, label: 'Abril' },
        { value: 5, label: 'Mayo' },
        { value: 6, label: 'Junio' },
        { value: 7, label: 'Julio' },
        { value: 8, label: 'Agosto' },
        { value: 9, label: 'Septiembre' },
        { value: 10, label: 'Octubre' },
        { value: 11, label: 'Noviembre' },
        { value: 12, label: 'Diciembre' }
    ];

    // Generate 24h time options (every 5 mins)
    timeOptions = computed(() => {
        const times: string[] = [];
        for (let h = 0; h < 24; h++) {
            for (let m = 0; m < 60; m += 5) {
                const hour = h.toString().padStart(2, '0');
                const min = m.toString().padStart(2, '0');
                times.push(`${hour}:${min}`);
            }
        }
        return times;
    });

    // Base Salida options based on Ingreso time
    baseSalidaOptions = computed(() => {
        const ingreso = this.editingValue().ingreso;
        const allTimes = this.timeOptions();

        if (!ingreso || ingreso.length < 5) return allTimes;

        return allTimes.filter(t => t > ingreso);
    });

    // Signals to control when to filter
    filterIngresoActive = signal(false);
    filterSalidaActive = signal(false);

    // Filtered options for Autocomplete (Text search)
    filteredIngresoOptions = computed(() => {
        if (!this.filterIngresoActive()) return this.timeOptions();

        const value = this.editingValue().ingreso || '';
        const filterValue = value.toLowerCase();
        return this.timeOptions().filter(option => option.includes(filterValue));
    });

    filteredSalidaOptions = computed(() => {
        if (!this.filterSalidaActive()) return this.baseSalidaOptions();

        const value = this.editingValue().salida || '';
        const filterValue = value.toLowerCase();
        return this.baseSalidaOptions().filter(option => option.includes(filterValue));
    });

    onTimeFocus(field: 'ingreso' | 'salida') {
        if (field === 'ingreso') this.filterIngresoActive.set(false);
        else this.filterSalidaActive.set(false);
    }

    onTimeInput(field: 'ingreso' | 'salida') {
        if (field === 'ingreso') this.filterIngresoActive.set(true);
        else this.filterSalidaActive.set(true);
    }

    ngOnInit() {
        this.profesionalService.getTiposPersonal().subscribe({
            next: (tipos) => {
                this.tiposPersonal.set(tipos);
                this.determineTipoFromRoute();
            },
            error: () => this.loadGrid()
        });
        this.initVoiceRecognition();
    }

    determineTipoFromRoute() {
        const routePath = this.route.snapshot.routeConfig?.path || '';
        const pathToTipoMap: Record<string, string> = {
            'medicos': 'Medico',
            'enfermeros': 'Enfermero',
            'imagenes': 'Imagenes',
            'laboratorio': 'Laboratorio',
            'nutricion': 'Nutricion',
            'terapia': 'Terapia'
        };

        const tipoName = pathToTipoMap[routePath];
        const tipos = this.tiposPersonal();

        if (tipoName) {
            const tipo = tipos.find(t => t.nombre.toLowerCase() === tipoName.toLowerCase());
            if (tipo) {
                this.currentTipoId.set(tipo.id);
            }
        }

        this.loadGrid();
    }

    createNewProfesional() {
        const dialogRef = this.dialog.open(ProfesionalDialogComponent, {
            width: '500px',
            data: {
                tipoPersonalId: this.currentTipoId() || null,
                tiposPersonal: this.tiposPersonal(),
                isAdmin: this.authService.isAdmin()
            }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.loading.set(true);
                this.profesionalService.create(result).subscribe({
                    next: () => {
                        this.snackBar.open('Personal creado correctamente', 'OK', { duration: 3000 });
                        this.loadGrid();
                    },
                    error: (err) => {
                        this.loading.set(false);
                        const msg = err.error?.detail || 'Error al crear personal';
                        this.snackBar.open(msg, 'Cerrar', { duration: 4000 });
                    }
                });
            }
        });
    }

    // ==================== EXPORTAR A EXCEL ====================
    async generarReporte() {
        const data = this.gridData();
        if (!data || data.personal.length === 0) {
            this.snackBar.open('No hay datos para generar el reporte', 'Cerrar', { duration: 3000 });
            return;
        }

        this.loading.set(true);

        try {
            const response = await fetch('/plantillas/Plantilla_Asistencia_TuaSusalud.xlsx');

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: No se encontró la plantilla`);
            }

            const arrayBuffer = await response.arrayBuffer();
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(arrayBuffer);
            const worksheet = workbook.worksheets[0];

            let currentRow = 4;

            data.personal.forEach((persona) => {
                const row = worksheet.getRow(currentRow);

                row.getCell(1).value = persona.ipressCodigoUnico || '';

                // Columna B: Nombre IPRESS (Concatenamos RED aquí para no descuadrar columnas)
                row.getCell(2).value = persona.ipressNombre || '';
                row.getCell(3).value = persona.ipressRed || '';

                // ELIMINADO: row.getCell(3) era RED, para alinear con plantilla:

                // Columna D (4): Tipo de Documento
                row.getCell(4).value = persona.tipoDocumento || 'DNI';

                // Columna E (5): Número de Documento
                row.getCell(5).value = persona.numDocumento || '';

                // Columna F (6): Profesión (Tipo Colegiatura)
                row.getCell(6).value = persona.tipoColegiatura || '';

                // Columna G (7): Número de Colegiatura
                row.getCell(7).value = persona.numeroColegiatura || '';

                // Columna H (8): Apellidos
                row.getCell(8).value = this.obtenerApellidos(persona.nombreCompleto);

                // Columna I (9): Nombres
                row.getCell(9).value = this.obtenerNombres(persona.nombreCompleto);

                // Columna J (10): Especialidad
                row.getCell(10).value = persona.especialidad || '';

                // Columna K (11): Servicio
                row.getCell(11).value = persona.servicio || '';

                const days = this.daysArray();
                let colIndex = 12;

                days.forEach(day => {
                    const cellData = persona.dias[day];

                    if (cellData && cellData.horaIngreso && cellData.horaSalida) {
                        row.getCell(colIndex).value = cellData.horaIngreso;
                        row.getCell(colIndex + 1).value = cellData.horaSalida;
                    } else {
                        row.getCell(colIndex).value = '';
                        row.getCell(colIndex + 1).value = '';
                    }

                    colIndex += 2;
                });

                row.commit();
                currentRow++;
            });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            });

            const fileName = `Asistencia_${this.tipoNombre()}_${this.monthName()}_${this.selectedYear()}.xlsx`;
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            link.click();
            URL.revokeObjectURL(link.href);

            this.loading.set(false);
            this.snackBar.open('✓ Reporte generado exitosamente', 'OK', { duration: 3000 });

        } catch (error: any) {
            this.loading.set(false);
            console.error('Error generando reporte:', error);
            this.snackBar.open(`Error: ${error.message}`, 'Cerrar', { duration: 4000 });
        }
    }


    // FUNCIÓN AUXILIAR: Convertir número de columna a letra
    private getColumnLetter(colIndex: number): string {
        let letter = '';
        while (colIndex > 0) {
            const remainder = (colIndex - 1) % 26;
            letter = String.fromCharCode(65 + remainder) + letter;
            colIndex = Math.floor((colIndex - 1) / 26);
        }
        return letter;
    }

    // FUNCIÓN AUXILIAR: Obtener apellidos del nombre completo
    private obtenerApellidos(nombreCompleto: string): string {
        // Asume formato: "Apellido1 Apellido2, Nombre1 Nombre2"
        // O formato: "Apellido1 Apellido2 Nombre1 Nombre2"

        if (nombreCompleto.includes(',')) {
            // Si tiene coma, los apellidos están antes de la coma
            return nombreCompleto.split(',')[0].trim();
        } else {
            // Si no tiene coma, asume que los primeros 2 son apellidos
            const partes = nombreCompleto.trim().split(' ');
            if (partes.length >= 3) {
                return `${partes[0]} ${partes[1]}`.trim();
            } else if (partes.length === 2) {
                return partes[0];
            }
            return nombreCompleto;
        }
    }

    // FUNCIÓN AUXILIAR: Obtener nombres del nombre completo
    private obtenerNombres(nombreCompleto: string): string {
        // Asume formato: "Apellido1 Apellido2, Nombre1 Nombre2"
        // O formato: "Apellido1 Apellido2 Nombre1 Nombre2"

        if (nombreCompleto.includes(',')) {
            // Si tiene coma, los nombres están después de la coma
            return nombreCompleto.split(',')[1].trim();
        } else {
            // Si no tiene coma, asume que después de los 2 primeros son nombres
            const partes = nombreCompleto.trim().split(' ');
            if (partes.length >= 3) {
                return partes.slice(2).join(' ');
            } else if (partes.length === 2) {
                return partes[1];
            }
            return '';
        }
    }
    // ==========================================================

    ngOnDestroy() {
        if (this.recognition) {
            this.recognition.stop();
        }
    }

    loadGrid() {
        this.loading.set(true);
        this.asistenciaService.getGrid(this.selectedYear(), this.selectedMonth(), this.currentTipoId()).subscribe({
            next: (data) => {
                this.gridData.set(data);
                this.loading.set(false);
            },
            error: (err) => {
                this.snackBar.open('Error cargando datos', 'Cerrar', { duration: 3000 });
                this.loading.set(false);
            }
        });
    }

    onMonthChange(month: number) {
        this.selectedMonth.set(month);
        this.loadGrid();
    }

    onYearChange(year: number) {
        this.selectedYear.set(year);
        this.loadGrid();
    }

    prevMonth() {
        if (this.selectedMonth() === 1) {
            this.selectedMonth.set(12);
            this.selectedYear.set(this.selectedYear() - 1);
        } else {
            this.selectedMonth.set(this.selectedMonth() - 1);
        }
        this.loadGrid();
    }

    nextMonth() {
        if (this.selectedMonth() === 12) {
            this.selectedMonth.set(1);
            this.selectedYear.set(this.selectedYear() + 1);
        } else {
            this.selectedMonth.set(this.selectedMonth() + 1);
        }
        this.loadGrid();
    }

    startEdit(personaId: number, day: number, existing?: AsistenciaDiaDto) {
        this.editingCell.set({ personaId, day });
        this.filterIngresoActive.set(false);
        this.filterSalidaActive.set(false);

        this.editingValue.set({
            id: existing?.id,
            ingreso: existing?.horaIngreso || '',
            salida: existing?.horaSalida || ''
        });
    }

    cancelEdit() {
        this.editingCell.set(null);
        this.voiceActive.set(false);
        if (this.recognition) {
            this.recognition.stop();
        }
    }

    saveEdit() {
        const cell = this.editingCell();
        if (!cell) return;

        const value = this.editingValue();

        if (!value.ingreso && !value.salida) {
            this.cancelEdit();
            return;
        }

        if (!value.ingreso || !value.salida) {
            this.snackBar.open('Debes ingresar ambas horas (Ingreso y Salida)', 'Cerrar', { duration: 3000 });
            return;
        }

        const fecha = `${this.selectedYear()}-${String(this.selectedMonth()).padStart(2, '0')}-${String(cell.day).padStart(2, '0')}`;

        this.asistenciaService.upsertAsistencia({
            personaId: cell.personaId,
            fecha,
            horaIngreso: value.ingreso,
            horaSalida: value.salida,
            observaciones: null,
            esDescanso: false
        }).subscribe({
            next: () => {
                this.snackBar.open('✓ Guardado', 'OK', { duration: 1500 });
                this.cancelEdit();
                this.loadGrid();
            },
            error: () => {
                this.snackBar.open('Error al guardar', 'Cerrar', { duration: 3000 });
            }
        });
    }

    deleteEdit() {
        const id = this.editingValue().id;
        if (!id) return;

        if (confirm('¿Estás seguro de eliminar este registro?')) {
            this.asistenciaService.deleteAsistencia(id).subscribe({
                next: () => {
                    this.snackBar.open('Registro eliminado', 'OK', { duration: 2000 });
                    this.cancelEdit();
                    this.loadGrid();
                },
                error: (err) => {
                    console.error(err);
                    this.snackBar.open('Error al eliminar', 'Cerrar', { duration: 3000 });
                }
            });
        }
    }

    setQuickTime(field: 'ingreso' | 'salida', time: string) {
        const current = this.editingValue();
        if (field === 'ingreso') {
            let newSalida = current.salida;
            if (current.salida && time >= current.salida) {
                newSalida = '';
            }
            this.editingValue.set({ ...current, ingreso: time, salida: newSalida });
        } else {
            this.editingValue.set({ ...current, salida: time });
        }
    }

    voiceStep: 'idle' | 'ingreso' | 'salida' = 'idle';

    initVoiceRecognition() {
        if ('webkitSpeechRecognition' in window) {
            this.recognition = new webkitSpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'es-PE';

            this.recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                this.voiceText.set(transcript);
                this.processVoiceStep(transcript);
            };

            this.recognition.onerror = (e: any) => {
                console.error('Voice error', e);
                this.voiceActive.set(false);
                this.voiceStep = 'idle';
                this.snackBar.open('No te entendí, intenta de nuevo.', 'Cerrar', { duration: 2000 });
            };

            this.recognition.onend = () => {
                if (this.voiceStep === 'idle') {
                    this.voiceActive.set(false);
                }
            };
        }
    }

    startVoice() {
        if (!this.recognition) {
            this.snackBar.open('Reconocimiento de voz no disponible', 'Cerrar', { duration: 3000 });
            return;
        }

        this.voiceActive.set(true);
        this.voiceStep = 'ingreso';
        this.voiceText.set('Escuchando ingreso...');

        this.speak('Dime la hora de ingreso', () => {
            try {
                this.recognition.start();
            } catch (e) {
                this.recognition.stop();
                this.recognition.start();
            }
        });
    }

    processVoiceStep(transcript: string) {
        const time = this.extractTimeFromText(transcript);

        if (!time) {
            this.speak('No entendí la hora. Repite por favor.', () => {
                this.recognition.start();
            });
            return;
        }

        const current = this.editingValue();

        if (this.voiceStep === 'ingreso') {
            this.setQuickTime('ingreso', time);
            this.voiceStep = 'salida';
            this.voiceText.set(`Ingreso: ${time}. Escuchando salida...`);

            setTimeout(() => {
                this.speak('Ahora, la salida', () => {
                    this.recognition.start();
                });
            }, 500);

        } else if (this.voiceStep === 'salida') {
            this.setQuickTime('salida', time);
            this.voiceStep = 'idle';
            this.voiceActive.set(false);
            this.speak(`Listo. Ingreso ${current.ingreso}, salida ${time}.`);
        }
    }

    extractTimeFromText(text: string): string | null {
        const lower = text.toLowerCase();

        const numbers: { [key: string]: string } = {
            'cero': '0', 'uno': '1', 'una': '1', 'dos': '2', 'tres': '3', 'cuatro': '4',
            'cinco': '5', 'seis': '6', 'siete': '7', 'ocho': '8', 'nueve': '9',
            'diez': '10', 'once': '11', 'doce': '12', 'trece': '13', 'catorce': '14',
            'quince': '15', 'dieciséis': '16', 'diecisiete': '17', 'dieciocho': '18',
            'diecinueve': '19', 'veinte': '20', 'veintiuno': '21', 'veintidós': '22',
            'veintitrés': '23', 'treinta': '30', 'cuarenta': '40', 'cuarenta y cinco': '45',
            'media': '30', 'cuarto': '15'
        };

        const directMatch = lower.match(/(\d{1,2})[:\s](\d{2})/);
        if (directMatch) {
            return `${directMatch[1].padStart(2, '0')}:${directMatch[2]}`;
        }

        let processed = lower;
        for (const [word, num] of Object.entries(numbers)) {
            processed = processed.replace(new RegExp(`\\b${word}\\b`, 'g'), num);
        }

        const numberMatch = processed.match(/(\d{1,2})\s+(\d{1,2})/);
        if (numberMatch) {
            return `${numberMatch[1].padStart(2, '0')}:${numberMatch[2].padStart(2, '0')}`;
        }

        const singleMatch = processed.match(/(\d{1,2})/);
        if (singleMatch) {
            const h = parseInt(singleMatch[1]);
            if (h >= 0 && h <= 23) {
                return `${singleMatch[1].padStart(2, '0')}:00`;
            }
        }

        return null;
    }

    speak(text: string, callback?: () => void) {
        if ('speechSynthesis' in window) {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'es-PE';
            utter.rate = 1.0;
            utter.onend = () => {
                if (callback) callback();
            };
            window.speechSynthesis.speak(utter);
        } else {
            console.warn('TTS not supported');
            if (callback) callback();
        }
    }

    stopVoice() {
        if (this.recognition) {
            this.recognition.stop();
        }
        this.voiceActive.set(false);
        this.voiceStep = 'idle';
        window.speechSynthesis.cancel();
    }

    getDayName(day: number): string {
        const date = new Date(this.selectedYear(), this.selectedMonth() - 1, day);
        const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        return days[date.getDay()];
    }

    isWeekend(day: number): boolean {
        const date = new Date(this.selectedYear(), this.selectedMonth() - 1, day);
        return date.getDay() === 0 || date.getDay() === 6;
    }

    isToday(day: number): boolean {
        const today = new Date();
        return day === today.getDate() &&
            this.selectedMonth() === today.getMonth() + 1 &&
            this.selectedYear() === today.getFullYear();
    }

    getCellData(persona: PersonaAsistenciaRowDto, day: number): AsistenciaDiaDto | undefined {
        return persona.dias[day];
    }

    isEditing(personaId: number, day: number): boolean {
        const cell = this.editingCell();
        return cell?.personaId === personaId && cell?.day === day;
    }

    @HostListener('document:keydown.escape')
    onEscape() {
        this.cancelEdit();
    }

    @HostListener('document:keydown.enter')
    onEnter() {
        if (this.editingCell()) {
            this.saveEdit();
        }
    }
}