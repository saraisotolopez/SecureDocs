# Modelo de datos

```mermaid
erDiagram
  DEPARTAMENTO ||--o{ USUARIO : organiza
  DEPARTAMENTO ||--o{ DOCUMENTO : clasifica
  ROL ||--o{ USUARIO : asignado
  ROL ||--o{ ROL_PERMISO : concede
  PERMISO ||--o{ ROL_PERMISO : incluido
  USUARIO ||--o{ DOCUMENTO : propietario
  USUARIO ||--o{ AUDITORIA : genera
  USUARIO ||--o{ TOKEN_REVOCADO : cierra
  ROL { int id PK string nombre }
  PERMISO { int id PK string nombre }
  ROL_PERMISO { int rol_id PK,FK int permiso_id PK,FK }
  DEPARTAMENTO { int id PK string nombre }
  USUARIO { int id PK string correo int rol_id FK int departamento_id FK int nivel_seguridad string pais string tipo_contrato string estado }
  DOCUMENTO { int id PK int propietario_id FK int departamento_id FK int nivel_confidencialidad string estado string pais datetime fecha_creacion }
  POLITICA { int id PK string codigo string nombre string descripcion }
  AUDITORIA { bigint id PK int usuario_id FK string recurso string accion string resultado string motivo datetime fecha }
  TOKEN_REVOCADO { string jti PK int usuario_id FK datetime vence datetime revocado_en }
```

El esquema SQL incorpora además descripción de permisos, cuenta hash de contraseña, contexto de auditoría e índices por fecha y actor. `rol_permiso` resuelve la relación muchos-a-muchos entre roles y permisos. Las contraseñas se guardan con bcrypt; los atributos del usuario se vuelven a consultar después de validar JWT.

El archivo `database/securedocs_lab.sql` crea la base `securedocs_lab`, las tablas, reglas del catálogo RBAC/ABAC y ocho cuentas de demostración. `token_revocado` permite invalidar el JWT cuando se cierra sesión. Es un script de instalación inicial para una base nueva, no una migración ni un script para ejecutar repetidamente sobre una base ya poblada.
