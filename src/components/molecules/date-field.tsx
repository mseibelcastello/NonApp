import { PickerField } from './picker-field';

const two = (n: number) => String(n).padStart(2, '0');

export type DateFieldProps = {
  label: string;
  /** DD/MM/AAAA, o vacío. */
  value: string;
  onChange: (value: string) => void;
};

export function DateField({ label, value, onChange }: DateFieldProps) {
  const [day, month, year] = value.split('/').map(Number);
  return (
    <PickerField
      label={label}
      text={value}
      icon="calendar"
      mode="date"
      initial={year ? new Date(year, month - 1, day, 12) : new Date()}
      onPick={(d) => onChange(`${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`)}
    />
  );
}
