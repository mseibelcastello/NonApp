import { isRunningInExpoGo } from 'expo';

/**
 * En Expo Go no existe el código nativo de Google, así que la app entra con un usuario local
 * y sin Drive. En el APK y en el development build siempre es `false`.
 */
export const isDemoMode = isRunningInExpoGo();
