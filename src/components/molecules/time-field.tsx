import { PickerField } from './picker-field';

const two = (n: number) => String(n).padStart(2, '0');

export type TimeFieldProps = {
  label: string;
  /** HH:MM, o vacío. */
  value: string;
  onChange: (value: string) => void;
};

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const initial = new Date();
  const [hour, minute] = value.split(':').map(Number);
  initial.setHours(value ? hour : 8, value ? minute : 0, 0, 0);
  return (
    <PickerField
      label={label}
      text={value}
      icon="clock"
      mode="time"
      initial={initial}
      onPick={(d) => onChange(`${two(d.getHours())}:${two(d.getMinutes())}`)}
    />
  );
}
