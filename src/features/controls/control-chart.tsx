import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text } from 'react-native-svg';

import { AppText } from '@/components/atoms';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { chartPoints, type Reading } from './chart';
import { formatWhen } from './logic';

/** Lugar para los números de los costados y de arriba. */
const PAD = { left: 40, right: 36, top: 18, bottom: 8 };

/** Evolución en el tiempo. En presión, la máxima es línea llena y la mínima punteada. */
export function ControlChart({ readings, height = 180 }: { readings: Reading[]; height?: number }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const inner = { width: Math.max(0, width - PAD.left - PAD.right), height: height - PAD.top - PAD.bottom };
  const chart = chartPoints(readings, inner.width, inner.height);
  const colors = [theme.primary, theme.waiting];
  const text = (n: number) => String(n).replace('.', ',');

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width ? (
        <Svg width={width} height={height}>
          {[...new Set([chart.max, chart.min])].map((value) => {
            const y = PAD.top + (chart.max === chart.min ? inner.height / 2 : value === chart.max ? 0 : inner.height);
            return (
              <Line key={value} x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke={theme.border} strokeWidth={0.5} />
            );
          })}
          <Text x={0} y={PAD.top + 4} fontSize={12} fill={theme.textSecondary}>{text(chart.max)}</Text>
          {chart.max === chart.min ? null : (
            <Text x={0} y={PAD.top + inner.height + 4} fontSize={12} fill={theme.textSecondary}>{text(chart.min)}</Text>
          )}
          {chart.series.map((points, index) => {
            const last = points[points.length - 1];
            return [
              <Polyline
                key={`line-${index}`}
                points={points.map((p) => `${PAD.left + p.x},${PAD.top + p.y}`).join(' ')}
                fill="none"
                stroke={colors[index]}
                strokeWidth={3}
                strokeDasharray={index ? '7 5' : undefined}
              />,
              ...points.map((p, i) => (
                <Circle key={`dot-${index}-${i}`} cx={PAD.left + p.x} cy={PAD.top + p.y} r={4} fill={colors[index]} />
              )),
              <Text
                key={`last-${index}`}
                x={PAD.left + last.x + 6}
                y={PAD.top + last.y + 5}
                fontSize={13}
                fontWeight="bold"
                fill={colors[index]}>
                {text(last.value)}
              </Text>,
            ];
          })}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      <View style={styles.dates}>
        <AppText variant="small" color="textSecondary">{formatWhen(chart.from).slice(0, 5)}</AppText>
        {chart.series.length > 1 ? (
          <AppText variant="small" color="textSecondary">— máxima   - - mínima</AppText>
        ) : null}
        <AppText variant="small" color="textSecondary">{formatWhen(chart.to).slice(0, 5)}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dates: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
});
