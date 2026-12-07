import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button } from '@/components/atoms';
import { Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { MONTH_NAMES, monthWeeks } from './month';

const WEEK = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

export type CalendarProps = {
  /** Día marcado; sin él, el calendario abre en el mes actual. */
  selected: Date | null;
  onPick: (date: Date) => void;
  onClose: () => void;
};

export function Calendar({ selected, onPick, onClose }: CalendarProps) {
  const theme = useTheme();
  const [today] = useState(() => new Date());
  const [month, setMonth] = useState(() => {
    const start = selected ?? today;
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const move = (months: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + months, 1));
  const same = (date: Date | null, day: number) =>
    date?.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && date.getDate() === day;

  const arrow = (symbol: string, label: string, months: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => move(months)} style={styles.arrow}>
      <AppText color="primary" style={styles.arrowText}>{symbol}</AppText>
    </Pressable>
  );

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.box, { backgroundColor: theme.background }]}>
          <View style={styles.header}>
            {arrow('«', 'Año anterior', -12)}
            {arrow('‹', 'Mes anterior', -1)}
            <AppText style={styles.title}>
              {MONTH_NAMES[month.getMonth()]} {month.getFullYear()}
            </AppText>
            {arrow('›', 'Mes siguiente', 1)}
            {arrow('»', 'Año siguiente', 12)}
          </View>
          <View style={styles.week}>
            {WEEK.map((name) => (
              <AppText key={name} variant="small" color="textSecondary" maxFontSizeMultiplier={1.2} style={styles.name}>
                {name}
              </AppText>
            ))}
          </View>
          {monthWeeks(month.getFullYear(), month.getMonth()).map((week, i) => (
            <View key={i} style={styles.week}>
              {week.map((day, j) =>
                day === null ? (
                  <View key={j} style={styles.day} />
                ) : (
                  <Pressable
                    key={j}
                    accessibilityRole="button"
                    accessibilityState={{ selected: same(selected, day) }}
                    onPress={() => onPick(new Date(month.getFullYear(), month.getMonth(), day, 12))}
                    style={[
                      styles.day,
                      same(today, day) && { borderWidth: 2, borderColor: theme.primary },
                      same(selected, day) && { backgroundColor: theme.primary },
                    ]}>
                    <AppText color={same(selected, day) ? 'onPrimary' : 'text'} maxFontSizeMultiplier={1.2}>
                      {day}
                    </AppText>
                  </Pressable>
                ),
              )}
            </View>
          ))}
          <View style={styles.footer}>
            <View style={styles.half}>
              <Button title="Cancelar" variant="secondary" onPress={onClose} />
            </View>
            <View style={styles.half}>
              <Button title="Hoy" onPress={() => onPick(today)} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: Spacing.md, backgroundColor: 'rgba(0,0,0,0.5)' },
  box: { gap: Spacing.xs, padding: Spacing.sm, borderRadius: Radius.md },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontWeight: '700' },
  arrow: { minWidth: 40, minHeight: TouchTarget, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 28 },
  week: { flexDirection: 'row' },
  name: { flex: 1, textAlign: 'center' },
  day: { flex: 1, height: TouchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.full },
  footer: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  half: { flex: 1 },
});
