import { FormField, type FormFieldProps } from './form-field';

export type ObservationFieldProps = Omit<FormFieldProps, 'label' | 'multiline'>;

/** Observación opcional que llevan los registros. */
export function ObservationField(props: ObservationFieldProps) {
  return (
    <FormField
      label="Observación (opcional)"
      placeholder="Escribí una observación..."
      multiline
      {...props}
    />
  );
}
