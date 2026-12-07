import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { ChipGroup, FormField } from '@/components/molecules';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { intervalOf, INTERVALS, joinTimes, parseTimes, scheduleTimes, type Schedule } from './logic';

const MODES = [
  { value: 'interval', label: 'Cada tantas horas' },
  { value: 'fixed', label: 'Horarios fijos' },
] as const;

const INTERVAL_OPTIONS = [
  ...INTERVALS.map((hours) => ({ value: String(hours), label: `${hours} h` })),
  { value: 'custom', label: 'Otro' },
];

export function ScheduleField({ value, onChange }: { value: Schedule; onChange: (value: Schedule) => void }) {
  const theme = useTheme();
  const set = (changes: Partial<Schedule>) => onChange({ ...value, ...changes });
  const times = scheduleTimes(value);
  const typed = parseTimes(value.draft);

  return (
    <View style={styles.group}>
      <ChipGroup
        label="Horarios"
        options={MODES}
        selected={[value.mode]}
        onToggle={(mode) => set({ mode })}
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
            selected={[value.custom === null ? String(value.every) : 'custom']}
            onToggle={(chosen) =>
              set(chosen === 'custom' ? { custom: value.custom ?? '' } : { every: Number(chosen), custom: null })
            }
          />
          {value.custom === null ? null : (
            <FormField
              label="Cada cuántas horas (ej. 3 o 48)"
              value={value.custom}
              onChangeText={(custom) => set({ custom })}
              keyboardType="number-pad"
            />
          )}
          {value.custom && intervalOf(value) === null ? (
            <AppText color="danger">Usá 1, 2, 3, 4, 6, 8, 12 o días enteros: 24, 48, 72...</AppText>
          ) : null}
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
            <View style={styles.times}>
              {value.fixed.map((time) => (
                <Pressable
                  key={time}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${time}`}
                  onPress={() => set({ fixed: value.fixed.filter((t) => t !== time) })}
                  style={[styles.time, { backgroundColor: theme.primary }]}>
                  <AppText variant="subtitle" color="onPrimary">{time}</AppText>
                  <AppText color="onPrimary" style={styles.remove}>✕</AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      )}
      {times === null ? (
        <AppText color="danger">Esa hora no es válida.</AppText>
      ) : (
        <AppText>{times.length ? `A las ${joinTimes(times)}.` : 'Sin horarios cargados.'}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  remove: { fontSize: 26, fontWeight: '700' },
});
