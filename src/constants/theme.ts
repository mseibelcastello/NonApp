export const Colors = {
  light: {
    text: '#1B1B1F',
    textSecondary: '#5F6368',
    background: '#FFFFFF',
    surface: '#F2F3F7',
    border: '#D5D7DE',
    primary: '#4F5DB8',
    onPrimary: '#FFFFFF',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
  },
  dark: {
    text: '#F2F2F5',
    textSecondary: '#B0B4BA',
    background: '#111214',
    surface: '#1F2125',
    border: '#3A3D44',
    primary: '#AAB4FF',
    onPrimary: '#161B4A',
    danger: '#FFB4AB',
    onDanger: '#5C0A07',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = { sm: 8, md: 12, full: 999 } as const;

export const FontSize = { small: 14, body: 16, subtitle: 20, title: 28 } as const;

/** Alto mínimo de cualquier elemento que se pueda tocar. */
export const TouchTarget = 48;
