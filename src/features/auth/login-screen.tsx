import { AppText, Button } from '@/components/atoms';
import { WelcomeTemplate } from '@/components/templates';

import { useAuth } from './auth-context';

export function LoginScreen() {
  const { busy, error, signIn } = useAuth();
  return (
    <WelcomeTemplate title="NonApp" message="Los datos se guardan en este celular y en tu Google Drive.">
      <Button title={busy ? 'Conectando...' : 'Continuar con Google'} disabled={busy} onPress={signIn} />
      {error ? <AppText color="danger">{error}</AppText> : null}
    </WelcomeTemplate>
  );
}
