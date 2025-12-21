import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Custom validators for password strength and matching
 */
export class PasswordValidators {
    /**
     * Validates password strength according to backend rules:
     * - Minimum 8 characters
     * - At least 1 uppercase letter
     * - At least 1 lowercase letter
     * - At least 1 number
     * - At least 1 special character
     */
    static strong(control: AbstractControl): ValidationErrors | null {
        const value = control.value;
        if (!value) return null;

        const hasUpperCase = /[A-Z]/.test(value);
        const hasLowerCase = /[a-z]/.test(value);
        const hasNumeric = /[0-9]/.test(value);
        const hasSpecialChar = /[\W_]/.test(value);
        const isLengthValid = value.length >= 8;

        const passwordValid = hasUpperCase && hasLowerCase && hasNumeric && hasSpecialChar && isLengthValid;

        return !passwordValid ? {
            passwordStrength: {
                hasUpperCase,
                hasLowerCase,
                hasNumeric,
                hasSpecialChar,
                isLengthValid
            }
        } : null;
    }

    /**
     * Validates that password confirmation matches
     * @param passwordField Name of the password field to match against
     */
    static matchPassword(passwordField: string): ValidatorFn {
        return (control: AbstractControl): ValidationErrors | null => {
            if (!control.parent) return null;

            const password = control.parent.get(passwordField)?.value;
            const confirm = control.value;

            return password === confirm ? null : { passwordMismatch: true };
        };
    }

    /**
     * Get password strength score (0-100)
     */
    static getStrengthScore(password: string): number {
        if (!password) return 0;

        let score = 0;

        // Length bonus
        if (password.length >= 8) score += 25;
        if (password.length >= 12) score += 15;

        // Character variety
        if (/[A-Z]/.test(password)) score += 20;
        if (/[a-z]/.test(password)) score += 20;
        if (/[0-9]/.test(password)) score += 20;
        if (/[\W_]/.test(password)) score += 20;

        return Math.min(score, 100);
    }

    /**
     * Get password strength level
     */
    static getStrengthLevel(score: number): 'weak' | 'medium' | 'strong' {
        if (score < 50) return 'weak';
        if (score < 80) return 'medium';
        return 'strong';
    }
}
