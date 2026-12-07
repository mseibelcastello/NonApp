import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, type KeyboardTypeOptions } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { FormField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { FormTemplate } from '@/components/templates';

import { normalizeLandline, normalizePhone } from './phone';

export type PersonField = { key: string; label: string; required?: boolean; keyboard?: KeyboardTypeOptions; phone?: boolean; landline?: boolean };

export type PersonFormProps = {
  fields: readonly PersonField[];
  initial: Record<string, string>;
  onSave: (values: Record<string, string | null>) => Promise<unknown>;
  onDelete?: () => Promise<unknown>;
};

/** Formulario común de contactos y profesionales. */
export function PersonForm({ fields, initial, onSave, onDelete }: PersonFormProps) {
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  /** Valor a guardar: `''` si está vacío, `null` si no es válido. */
  const clean = (f: PersonField) => {
    const value = values[f.key] ?? '';
    if (f.landline) return normalizeLandline(value);
    return f.phone ? normalizePhone(value) : value.trim();
  };
  const problem = (f: PersonField) => {
    const value = clean(f);
    if (value === null) return 'Poné código de área y número, sin 0 ni 15 (10 dígitos).';
    return f.required && !value ? 'Este dato es obligatorio.' : undefined;
  };

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      router.back();
    } catch {
      setFailure(message);
      setBusy(false);
    }
  }

  function save() {
    setSubmitted(true);
    if (fields.some(problem)) return;
    const result = Object.fromEntries(fields.map((f) => [f.key, clean(f) || null]));
    run(() => onSave(result), 'No se pudo guardar.');
  }

  const confirmDelete = () =>
    Alert.alert('Eliminar', '¿Querés eliminarlo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => run(onDelete!, 'No se puede eliminar porque tiene registros asociados.'),
      },
    ]);

  return (
    <FormTemplate>
      <Form onSubmit={save} submitDisabled={busy}>
        {fields.map((f) => (
          <FormField
            key={f.key}
            label={f.required ? f.label : `${f.label} (opcional)`}
            value={values[f.key] ?? ''}
            onChangeText={(text) => setValues((v) => ({ ...v, [f.key]: text }))}
            keyboardType={f.keyboard}
            error={submitted ? problem(f) : undefined}
          />
        ))}
      </Form>
      {failure ? <AppText color="danger">{failure}</AppText> : null}
      {onDelete ? <Button title="Eliminar" variant="danger" disabled={busy} onPress={confirmDelete} /> : null}
    </FormTemplate>
  );
}
