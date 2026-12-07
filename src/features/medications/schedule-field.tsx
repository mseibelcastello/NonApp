import { StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup, FormField } from '@/components/molecules';
import { Spacing } from '@/constants/theme';

import { INTERVALS, joinTimes, parseTimes, scheduleTimes, type Schedule } from './logic';

const MODES = [
  { value: 'interval', label: 'Cada tantas horas' },
  { value: 'fixed', label: 'Horarios fijos' },
] as const;

const INTERVAL_OPTIONS = INTERVALS.map((hours) => ({ value: String(hours), label: `${hours} h` }));

export function ScheduleField({ value, onChange }: { value: Schedule; onChange: (value: Schedule) => void }) {
  const set = (changes: Partial<Schedule>) => onChange({ ...value, ...changes });
  const times = scheduleTimes(value);
  const typed = parseTimes(value.draft);

  return (
    <View style={styles.group}>
      <ChipGroup
        label="Horarios"
        options={MODES}
        selected={[value.mode]}
        // Los horarios fijos son diarios.
        onToggle={(mode) => set({ mode, every: Math.min(value.every, 24) })}
      />
      {value.mode === 'interval' ? (
        <>
          <FormField
            label="Primera toma (ej. 8 o 0830)"
            value={value.first}
            onChangeText={(first) => set({ first })}
            keyboardType="number-pad"
          />
          <ChipGroup
            label="Cada"
            options={INTERVAL_OPTIONS}
            selected={[String(value.every)]}
            onToggle={(every) => set({ every: Number(every) })}
          />
        </>
      ) : (
        <>
          <FormField
            label="Hora (ej. 8 o 2030)"
            value={value.draft}
            onChangeText={(draft) => set({ draft })}
            keyboardType="number-pad"
          />
          <Button
            title="Agregar horario"
            variant="secondary"
            disabled={!typed?.length}
            onPress={() => set({ fixed: [...new Set([...value.fixed, ...(typed ?? [])])].sort(), draft: '' })}
          />
          {value.fixed.length ? (
            <ChipGroup
              label="Tocá un horario para quitarlo"
              options={value.fixed.map((time) => ({ value: time, label: `${time} ✕` }))}
              selected={value.fixed}
              onToggle={(time) => set({ fixed: value.fixed.filter((t) => t !== time) })}
            />
          ) : null}
        </>
      )}
      {times === null ? (
        <AppText color="danger">Esa hora no es válida.</AppText>
      ) : (
        <AppText>{times.length ? `Se toma a las ${joinTimes(times)}.` : 'Sin horarios cargados.'}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.sm },
});
