# Arquitectura de SecureDocs

```mermaid
flowchart TB
  Browser[Consola web · HTML, CSS y JavaScript] -->|REST + JSON| Express[API Express]
  Express --> Auth[Autenticación JWT]
  Auth --> AuthDB[(MySQL · usuario / rol)]
  Express --> RBAC[Middleware RBAC]
  RBAC --> Matrix[(MySQL · rol_permiso / permiso)]
  RBAC --> Policy[Motor ABAC central]
  Policy --> Resource[Controladores de expedientes y cuentas]
  Resource --> Data[(MySQL · documento / departamento)]
  Express --> Audit[Servicio de bitácora]
  Audit --> Log[(MySQL · auditoria)]
```

La consola web es servida por el mismo proceso Express y no necesita framework ni compilación. El navegador conserva el token de la sesión actual en `sessionStorage` y envía cada solicitud a la API. El backend vuelve a consultar la cuenta actual; de ese modo una suspensión, cambio de rol o cambio de nivel tiene efecto en la siguiente petición, aunque el token todavía no haya vencido. Al cerrar sesión se registra el `jti` en `token_revocado`, por lo que ese token deja de funcionar también si se copia a otro cliente.

## Límites de responsabilidad

- `middlewares/auth.js`: valida JWT, obtiene atributos actuales y detiene cuentas inactivas.
- `middlewares/rbac.js`: pregunta a la matriz relacional si existe el permiso requerido.
- `utils/policyEngine.js`: concentra las condiciones ABAC y sus motivos de denegación.
- `controllers/`: ejecuta la operación únicamente después de RBAC y ABAC.
- `utils/auditoria.js`: escribe decisión, motivo y contexto.
- `web/`: muestra expedientes visibles, personas autorizadas y bitácora según el rol.

El token identifica una sesión, no concede funciones por sí mismo. Por ejemplo, solo la ruta `PATCH /usuarios/:id/rol`, protegida con `ASIGNAR_ROLES`, puede cambiar la relación entre cuenta y rol.
