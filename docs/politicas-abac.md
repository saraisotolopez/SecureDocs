# Políticas ABAC del archivo

`src/utils/policyEngine.js` es el registro central de reglas. El controlador reúne el usuario autenticado, el expediente, la acción y el contexto (`hora`, `fecha`, `ip`, `ubicación`, `dispositivo`). Solo se concede la solicitud si todas las políticas que aplican pasan. Los motivos incluyen el código de regla para que se puedan explicar en las capturas.

| Código | Atributos revisados | Regla aplicada |
|---|---|---|
| `AREA` | rol, departamento de la persona y del expediente | Empleado, supervisor y gerente consultan documentos de su propio departamento. Auditor e invitado no se limitan por área: el auditor necesita cobertura entre áreas y el invitado ya queda limitado por `VISITA`. |
| `NIVEL` | nivel de seguridad, nivel de confidencialidad | El nivel personal debe alcanzar el nivel del expediente. Aplica a todos los roles, incluido el administrador. |
| `DUENO` | acción, rol, id de persona, propietario | Para `UPDATE`, la persona debe ser propietaria, salvo gerente o administrador. |
| `HORARIO` | nivel de confidencialidad, hora | Nivel 4 o 5 requiere hora local entre 08:00 inclusive y 18:00 exclusive. |
| `PAIS` | país de persona y expediente | Ambos valores deben coincidir. |
| `EQUIPO` | nivel de confidencialidad, dispositivo | Nivel 4 o 5 requiere `CORPORATIVO`. |
| `CUENTA` | estado de persona | Solo se autentican cuentas activas. La comprobación de estado también está en el middleware de autenticación para impedir que una cuenta suspendida alcance rutas protegidas. |
| `VISITA` | rol, tipo de contrato, nivel, estado del expediente | Invitado debe ser externo; el documento debe tener nivel 1 o menor y estar publicado. |

La tabla `politica` guarda el catálogo y la explicación que se presenta en el modelo de datos. La lógica ejecutable y sus excepciones están juntas en `policyEngine.js`; no hay cambios de política repartidos entre los controladores. Al cambiar una condición para el laboratorio, actualiza allí la regla correspondiente.

## Atributos de entorno para la demostración

El backend registra IP, ubicación indicada y dispositivo en auditoría. El dispositivo se envía con el encabezado `x-dispositivo: CORPORATIVO` o `x-dispositivo: PERSONAL`; sin encabezado se asume `PERSONAL`. En modo local (`NODE_ENV=development`) se puede probar el horario con `x-hora-simulada: 22:15`. El encabezado temporal solo permite demostrar la regla sin esperar a la noche. En una instalación real el dispositivo y la ubicación deben venir de señales de confianza, no de un valor libre enviado por el navegador.

## Cadena de autorización

```mermaid
sequenceDiagram
  actor Persona
  participant API as API SecureDocs
  participant JWT as Autenticación
  participant RBAC as Matriz rol_permiso
  participant ABAC as Registro de políticas
  participant DB as MySQL y bitácora
  Persona->>API: Operación + token
  API->>JWT: Verificar token y cuenta ACTIVA
  JWT->>DB: Leer rol y atributos actuales
  API->>RBAC: Comprobar permiso requerido
  RBAC-->>API: Permitir o denegar
  API->>ABAC: Evaluar persona, expediente, acción y entorno
  ABAC-->>API: Decisión y motivo
  API->>DB: Guardar resultado de auditoría
  API-->>Persona: Respuesta
```
