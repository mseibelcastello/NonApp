# Componentes (atomic design)

| Nivel | Carpeta | Puede importar de |
|---|---|---|
| Átomos | `atoms/` | `constants`, `hooks` |
| Moléculas | `molecules/` | átomos |
| Organismos | `organisms/` | átomos y moléculas |
| Plantillas | `templates/` | todos los anteriores |
| Páginas | `../app/` | todos (son las rutas de expo-router) |

Los componentes no acceden a datos: reciben todo por props.
