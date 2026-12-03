import { Linking } from 'react-native';

/** Sin teléfono, WhatsApp deja elegir los destinatarios. El número va con código de país. */
export async function sendWhatsApp(message: string, phone?: string) {
  const number = phone?.replace(/\D/g, '') ?? '';
  await Linking.openURL(`https://wa.me/${number}?text=${encodeURIComponent(message)}`);
}
