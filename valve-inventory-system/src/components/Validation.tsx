import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

export interface ValidationRule {
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
  message?: string;
}

export interface FieldValidation {
  value: any;
  rules: ValidationRule;
  label?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  field?: string;
}

export function validateField({ value, rules, label = 'Campo' }: FieldValidation): ValidationResult {
  const errors: string[] = [];

  // Validación requerida
  if (rules.required) {
    if (value === null || value === undefined || value === '') {
      errors.push(`${label} es requerido`);
      return { isValid: false, errors, field: label };
    }
  }

  // Si el campo está vacío y no es requerido, es válido
  if (!rules.required && (value === null || value === undefined || value === '')) {
    return { isValid: true, errors: [] };
  }

  // Validación de longitud mínima
  if (rules.min !== undefined && typeof value === 'string' && value.length < rules.min) {
    errors.push(`${label} debe tener al menos ${rules.min} caracteres`);
  }

  // Validación de longitud máxima
  if (rules.max !== undefined && typeof value === 'string' && value.length > rules.max) {
    errors.push(`${label} no puede tener más de ${rules.max} caracteres`);
  }

  // Validación de valor mínimo
  if (rules.min !== undefined && typeof value === 'number' && value < rules.min) {
    errors.push(`${label} debe ser mayor o igual a ${rules.min}`);
  }

  // Validación de valor máximo
  if (rules.max !== undefined && typeof value === 'number' && value > rules.max) {
    errors.push(`${label} debe ser menor o igual a ${rules.max}`);
  }

  // Validación de patrón
  if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
    errors.push(rules.message || `${label} no tiene el formato correcto`);
  }

  // Validación personalizada
  if (rules.custom) {
    const customError = rules.custom(value);
    if (customError) {
      errors.push(customError);
    }
  }

  return { isValid: errors.length === 0, errors, field: label };
}

export function validateForm(fields: Record<string, FieldValidation>): {
  isValid: boolean;
  results: Record<string, ValidationResult>;
  errors: Record<string, string[]>;
} {
  const results: Record<string, ValidationResult> = {};
  const errors: Record<string, string[]> = {};

  for (const [fieldName, fieldConfig] of Object.entries(fields)) {
    const result = validateField(fieldConfig);
    results[fieldName] = result;
    
    if (!result.isValid) {
      errors[fieldName] = result.errors;
    }
  }

  const isValid = Object.values(errors).every(errorList => errorList.length === 0);

  return { isValid, results, errors };
}

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  required?: boolean;
  helpText?: string;
}

export function FormField({ label, children, error, required, helpText }: FormFieldProps) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      <div className={error ? 'ring-1 ring-red-300 rounded-md' : ''}>
        {children}
      </div>
      
      {error && (
        <div className="flex items-center text-sm text-red-600">
          <AlertCircle className="h-4 w-4 mr-1 flex-shrink-0" />
          {error}
        </div>
      )}
      
      {helpText && !error && (
        <p className="text-sm text-gray-500">{helpText}</p>
      )}
    </div>
  );
}

interface ValidationMessageProps {
  isValid: boolean;
  message: string;
  successMessage?: string;
}

export function ValidationMessage({ isValid, message, successMessage }: ValidationMessageProps) {
  if (isValid && successMessage) {
    return (
      <div className="flex items-center text-sm text-green-600">
        <CheckCircle className="h-4 w-4 mr-1 flex-shrink-0" />
        {successMessage}
      </div>
    );
  }

  return (
    <div className="flex items-center text-sm text-red-600">
      <AlertCircle className="h-4 w-4 mr-1 flex-shrink-0" />
      {message}
    </div>
  );
}

// Hook para validación en tiempo real
export function useFormValidation(
  initialValues: Record<string, any>,
  validationRules: Record<string, ValidationRule>
) {
  const [values, setValues] = React.useState(initialValues);
  const [errors, setErrors] = React.useState<Record<string, string[]>>({});
  const [touchedFields, setTouchedFields] = React.useState<Record<string, boolean>>({});

  const validateSingleField = React.useCallback((fieldName: string, value: any) => {
    const rule = validationRules[fieldName];
    if (!rule) return { isValid: true, errors: [] };

    const result = validateField({
      value,
      rules: rule,
      label: fieldName
    });

    setErrors(prev => ({
      ...prev,
      [fieldName]: result.isValid ? [] : result.errors
    }));

    return result;
  }, [validationRules]);

  const setValue = React.useCallback((fieldName: string, value: any) => {
    setValues(prev => ({ ...prev, [fieldName]: value }));
    
    // Validar en tiempo real si el campo ya fue touched
    if (touchedFields[fieldName]) {
      validateSingleField(fieldName, value);
    }
  }, [touchedFields, validateSingleField]);

  const markFieldTouched = React.useCallback((fieldName: string) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
    
    // Validar cuando se toca el campo
    const value = values[fieldName];
    validateSingleField(fieldName, value);
  }, [values, validateSingleField]);

  const validateAll = React.useCallback(() => {
    const formFields: Record<string, FieldValidation> = {};
    
    for (const [fieldName, rule] of Object.entries(validationRules)) {
      formFields[fieldName] = {
        value: values[fieldName],
        rules: rule,
        label: fieldName
      };
    }

    const result = validateForm(formFields);
    setErrors(result.errors);
    
    return result.isValid;
  }, [values, validationRules]);

  const reset = React.useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouchedFields({});
  }, [initialValues]);

  return {
    values,
    errors,
    touched: touchedFields,
    setValue,
    setTouched: markFieldTouched,
    validateField: validateSingleField,
    validateAll,
    reset,
    isValid: Object.values(errors).every(errorList => errorList.length === 0)
  };
}