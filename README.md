# SecureDocs | Archivo con acceso contextual

SecureDocs es una API y una pequeña consola web para gestionar documentos internos de **TechCorp S.A.**, el caso obligatorio del laboratorio. Cada solicitud pasa por dos controles independientes: **RBAC** comprueba la operación asignada al rol; **ABAC** decide si usuario, documento y contexto cumplen las políticas centrales. Las decisiones dejan una razón en la bitácora.

La identidad visual, la distribución de módulos, los datos de demostración y los cinco escenarios adicionales son propios. La implementación conserva los seis roles, las ocho políticas ABAC, los endpoints mínimos y los casos obligatorios.

## Requisitos locales

- Node.js 20 o superior y npm.
- XAMPP con MySQL/MariaDB iniciado (o una instancia MySQL compatible).
- Navegador web. Postman es opcional; la consola incluida permite hacer las demostraciones desde el navegador.

No hace falta instalar extensiones de VS Code. Thunder Client o una extensión de SQL son opcionales.

## Preparar y ejecutar

1. En XAMPP inicia **MySQL**.
2. En phpMyAdmin (`http://localhost/phpmyadmin`) importa `database/securedocs_lab.sql`. El script crea la base `securedocs_lab`, sus tablas, la matriz RBAC, las políticas y datos de demostración.
3. En PowerShell copia la configuración de ejemplo:

   ```powershell
   Copy-Item .env.example .env
   ```

   Ajusta `DB_USER` y `DB_PASSWORD` a tu instalación local. Reemplaza también `JWT_SECRET` por una clave propia; puedes generar una con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. En la carpeta del proyecto ejecuta:

   ```powershell
   npm install
   npm run dev
   ```

5. Abre `http://localhost:3000` para la consola visual. La API queda en el mismo puerto.

### Usuarios de demostración

La clave de todos los usuarios es `Segura2026!`.

| Correo | Rol | Uso recomendado |
|---|---|---|
| `ines.admin@techcorp.test` | ADMINISTRADOR | Gestionar usuarios y asignar roles |
| `mateo.gerencia@techcorp.test` | GERENTE | Revisar expedientes de Finanzas |
| `sol.supervision@techcorp.test` | SUPERVISOR | Aprobar documentos de Finanzas |
| `luz.finanzas@techcorp.test` | EMPLEADO | Crear y consultar su área |
| `omar.auditoria@techcorp.test` | AUDITOR | Consultar y revisar la bitácora |
| `visita@externo.test` | INVITADO | Ver expediente publicado de nivel 1 |
| `eva.rrhh@techcorp.test` | EMPLEADO | Demostrar denegación por departamento |
| `nora.finanzas@techcorp.test` | EMPLEADO | Demostrar el control de propiedad |

Son cuentas exclusivamente locales para el laboratorio. Cambia la clave y el secreto JWT antes de cualquier despliegue.

## Probar el flujo de permisos

En la consola, inicia sesión con `ines.admin@techcorp.test`, abre **Personas** y asigna el rol `EMPLEADO` a `eva.rrhh@techcorp.test`. El backend consulta el token y la matriz de permisos en la base: cambiar de rol requiere `ASIGNAR_ROLES`; conocer la URL o enviar un token de otro rol no concede ese permiso.

Para probar desde Postman, el login es `POST /auth/login` con JSON `{ "correo": "sol.supervision@techcorp.test", "password": "Segura2026!" }`. Envía el token como `Authorization: Bearer <token>`. En documentos confidenciales, el contexto de dispositivo se demuestra con `x-dispositivo: CORPORATIVO`; el valor predeterminado es `PERSONAL`.

Las rutas mínimas del enunciado están implementadas: `POST /auth/login`, `GET/POST /usuarios`, `PUT /usuarios/:id`, `GET/POST /documentos`, `GET/PUT/DELETE /documentos/:id`, `POST /documentos/:id/aprobar` y `GET /auditoria`. La sesión se consulta con `GET /auth/me` y se cierra con `POST /auth/logout`, que revoca el JWT. La asignación de rol usa `PATCH /usuarios/:id/rol`; los catálogos se sirven en `GET /usuarios/roles` y `GET /usuarios/departamentos`.

## Diseño de autorización

```mermaid
flowchart LR
  A[Petición] --> B[JWT y estado de cuenta]
  B --> C[RBAC: rol_permiso]
  C -->|sin permiso| D[403 y bitácora]
  C -->|con permiso| E[ABAC: políticas centrales]
  E -->|no cumple| D
  E -->|cumple| F[Servicio de expedientes]
  F --> G[Bitácora]
```

La matriz completa está en [`docs/matriz-rbac.md`](docs/matriz-rbac.md); las reglas están en [`docs/politicas-abac.md`](docs/politicas-abac.md); los diagramas de arquitectura y datos están en [`docs/arquitectura.md`](docs/arquitectura.md) y [`docs/modelo-datos.md`](docs/modelo-datos.md).

## Demostración y entrega

La guía [`docs/guion-demostracion.md`](docs/guion-demostracion.md) organiza los 12 escenarios del laboratorio y propone cinco casos adicionales. Para la entrega añade tus capturas propias de respuestas permitidas/denegadas y de la bitácora, el diagrama exportado si tu docente lo pide como imagen, y el video de ejecución. No presentes las cuentas locales como usuarios reales.

## Estructura

```text
src/             API Express, autenticación, permisos, políticas y servicios
database/        esquema, permisos, reglas y datos de muestra originales
web/             consola visual propia, servida por Express
docs/            matriz RBAC, reglas ABAC y guion de evidencia
```

## Diseño de la consola

La interfaz usa el tema **Rosa Cuarzo**: paleta pastel, ilustración SVG propia en el ingreso, flores y brillos decorativos, y tipografías Playfair Display, Quicksand y Dancing Script (Google Fonts, requieren internet la primera vez). En la barra superior hay selectores de **Dispositivo** y **Hora simulada** para demostrar las políticas de horario y equipo sin usar Postman (la hora simulada solo funciona con `NODE_ENV=development`). En la pantalla de ingreso, los botones de cuentas de demostración rellenan el formulario.

## Ejecutar con Docker (opcional)

Requiere Docker Desktop. Desde la carpeta del proyecto:

```powershell
docker compose up -d --build
```

| Servicio | URL | Notas |
|---|---|---|
| Consola y API | http://localhost:3000 | Contenedor `securedocs-api` |
| MySQL | `localhost:3307` | Puerto 3307 para no chocar con XAMPP; la base `securedocs_lab` se importa sola la primera vez |
| phpMyAdmin | http://localhost:8081 | Entra sin contraseña adicional |

Comandos útiles: `docker compose ps`, `docker compose logs -f api`, `docker compose down` (conserva datos) y `docker compose down -v` (borra la base para volver a empezar). Si usas Docker no necesitas iniciar MySQL de XAMPP.

Para cambiar el secreto JWT o la clave de MySQL, crea un `.env` junto a `docker-compose.yml` con `JWT_SECRET=...` y `DB_ROOT_PASSWORD=...`.

## Postman

Importa `postman/SecureDocs.postman_collection.json`. Ejecuta primero la carpeta **00 · Login** (guarda un token por cuenta) y luego el resto en orden con **Run collection**. Cada solicitud incluye pruebas que marcan en verde cuando el resultado HTTP coincide con lo esperado. La lista de capturas y el orden de ejecución están en [`docs/checklist-entrega.md`](docs/checklist-entrega.md).
