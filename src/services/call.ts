import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { isDemoMode } from './runtime';

/** Devuelve `false` si no se pudo llamar sin pasar por el marcador. */
async function callDirectly(number: string) {
  // Expo Go no tiene el permiso de llamadas, y iOS siempre pide confirmar.
  if (Platform.OS !== 'android' || isDemoMode) return false;
  try {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CALL_PHONE);
    if (result !== PermissionsAndroid.RESULTS.GRANTED) return false;
    await IntentLauncher.startActivityAsync('android.intent.action.CALL', { data: `tel:${number}` });
    return true;
  } catch {
    return false;
  }
}

/** Llama directo si se puede; si no, abre el marcador con el número puesto. */
export async function call(number: string) {
  if (!(await callDirectly(number))) await Linking.openURL(`tel:${number}`);
}
