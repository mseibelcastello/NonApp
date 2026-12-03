import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { AppText } from '@/components/atoms';
import { ChipGroup, EmptyState, FormField } from '@/components/molecules';
import { Form } from '@/components/organisms';
import { FormTemplate } from '@/components/templates';
import { getElder, saveElder } from '@/db';
import { useAuth } from '@/features/auth';
import {
  BLOOD_GROUPS,
  EMPTY_VALUES,
  maskDate,
  toValues,
  validate,
  type ElderErrors,
  type ElderValues,
} from '@/features/elder/form';
import { useSync } from '@/features/sync';

const BLOOD_OPTIONS = BLOOD_GROUPS.map((value) => ({ value, label: value }));

export default function ElderScreen() {
  const db = useSQLiteContext();
  const { session } = useAuth();
  const { syncNow } = useSync();
  const [values, setValues] = useState<ElderValues>(EMPTY_VALUES);
  const [previousDni, setPreviousDni] = useState<number | null>(null);
  const [errors, setErrors] = useState<ElderErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    getElder(db)
      .then((elder) => {
        if (elder) {
          setValues(toValues(elder));
          setPreviousDni(elder.dni);
        }
        setLoading(false);
      })
      .catch((error: Error) => setFailure(error.message));
  }, [db]);

  const set = <K extends keyof ElderValues>(key: K) => (value: ElderValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function save() {
    const result = validate(values);
    setErrors(result.errors ?? {});
    if (!result.elder) return;
    setSaving(true);
    setFailure(null);
    try {
      await saveElder(db, result.elder, previousDni, session!.email);
      router.back();
      // `anciana` es WITHOUT ROWID y SQLite no avisa sus cambios: se sincroniza a mano.
      syncNow();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'No se pudo guardar.');
      setSaving(false);
    }
  }

  // No se muestra el formulario vacío si no se pudo leer la ficha.
  if (loading) {
    return (
      <FormTemplate>
        <EmptyState message={failure ?? 'Cargando...'} />
      </FormTemplate>
    );
  }

  return (
    <FormTemplate>
      <Form onSubmit={save} submitDisabled={saving}>
        <FormField label="DNI" value={values.dni} onChangeText={set('dni')} keyboardType="number-pad" error={errors.dni} />
        <FormField label="Nombre y apellido" value={values.name} onChangeText={set('name')} error={errors.name} />
        <FormField
          label="Fecha de nacimiento"
          placeholder="DD/MM/AAAA"
          value={values.birthDate}
          onChangeText={(text) => set('birthDate')(maskDate(text))}
          keyboardType="number-pad"
          error={errors.birthDate}
        />
        <ChipGroup
          label="Grupo sanguíneo"
          options={BLOOD_OPTIONS}
          selected={values.bloodGroup ? [values.bloodGroup] : []}
          onToggle={set('bloodGroup')}
        />
        {errors.bloodGroup ? (
          <AppText variant="small" color="danger">
            {errors.bloodGroup}
          </AppText>
        ) : null}
        <FormField label="Alergias (opcional)" value={values.allergies} onChangeText={set('allergies')} multiline />
        <FormField label="Obra social (opcional)" value={values.insurance} onChangeText={set('insurance')} />
        <FormField
          label="Establecimiento de salud de cabecera (opcional)"
          value={values.healthCenter}
          onChangeText={set('healthCenter')}
        />
        {failure ? <AppText color="danger">{failure}</AppText> : null}
      </Form>
    </FormTemplate>
  );
}
