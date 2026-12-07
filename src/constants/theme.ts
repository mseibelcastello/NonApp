// Paleta cálida de alto contraste, pensada para leer bien con la vista cansada.
export const Colors = {
  light: {
    text: '#1F1B16',
    textSecondary: '#4A433A',
    background: '#FFFBF5',
    surface: '#F4EDE2',
    border: '#8A7F70',
    primary: '#0B5C63',
    onPrimary: '#FFFFFF',
    danger: '#A1260D',
    onDanger: '#FFFFFF',
    // Fondos y bordes según el estado de un registro.
    lateSoft: '#F9DDD6',
    late: '#A1260D',
    waitingSoft: '#FBEBC2',
    waiting: '#7A5300',
    doneSoft: '#DCEFD9',
    done: '#25601F',
  },
  dark: {
    text: '#F7F1E8',
    textSecondary: '#CFC6B8',
    background: '#15120E',
    surface: '#26211A',
    border: '#8F8475',
    primary: '#7FD0D6',
    onPrimary: '#00363B',
    danger: '#FFB4A3',
    onDanger: '#5F1200',
    lateSoft: '#4A1B12',
    late: '#FFB4A3',
    waitingSoft: '#3F3008',
    waiting: '#F2C45A',
    doneSoft: '#17361A',
    done: '#9BD890',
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
