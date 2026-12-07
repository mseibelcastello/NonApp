# NonApp

App para el cuidado de una persona mayor, hecha con Expo y React Native.

```bash
npm install
npx expo start
```

La organización de los componentes está en `src/components/README.md`.

## Verificaciones

```bash
npm test          # reglas de sincronización
npx tsc --noEmit
npx expo lint
```

## Modo prueba en Expo Go

```bash
npx expo start --go
```

Entra directo, sin inicio de sesión, Google ni Drive. Para probar esas partes hace falta compilar la app.
