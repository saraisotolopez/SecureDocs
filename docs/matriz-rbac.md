# Matriz RBAC de SecureDocs

RBAC concede las operaciones generales. El motor ABAC evalúa después si esa operación tiene sentido para esa persona, expediente y contexto. La matriz implementada en `rol_permiso` sigue los permisos base del laboratorio.

| Operación | Administrador | Gerente | Supervisor | Empleado | Auditor | Invitado |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Crear expediente | ✓ | ✓ | ✓ | ✓ | — | — |
| Consultar expediente | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Modificar expediente | ✓ | ✓ | ✓ | ✓ | — | — |
| Eliminar expediente | ✓ | ✓ | — | — | — | — |
| Aprobar expediente | ✓ | ✓ | ✓ | — | — | — |
| Ver bitácora | ✓ | ✓ | — | — | ✓ | — |
| Gestionar cuentas | ✓ | — | — | — | — | — |
| Asignar roles | ✓ | — | — | — | — | — |

El cambio de rol está aislado en `PATCH /usuarios/:id/rol` y exige `ASIGNAR_ROLES`. Crear cuentas exige ambos permisos administrativos porque cada cuenta debe recibir un rol inicial. La edición ordinaria de una cuenta no cambia el rol. Cada permiso se lee de MySQL en el middleware `src/middlewares/rbac.js`; el token no trae una copia de permisos que pueda quedar obsoleta.

## Ejemplo de decisión en dos pasos

Nora (EMPLEADO) puede invocar `PUT /documentos/2` por RBAC (`MODIFICAR_DOCUMENTO`). ABAC aún comprueba el departamento, el nivel y la propiedad; como Luz creó el expediente 2, Nora recibe 403 con motivo `DUENO`.
