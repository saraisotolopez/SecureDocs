# Guion de demostración y evidencia

Importa una vez `database/securedocs_lab.sql`, inicia el servidor y usa las cuentas de la tabla del README. Al importar la semilla por primera vez los documentos quedan en este orden: 1 Guía de rendición de viáticos, 2 Solicitud de compra de equipos, 3 Proyección de caja trimestral, 4 Manual de inducción, 5 Hoja de ruta de sistemas, 6 Cierre mensual de gastos, 7 Contrato regional de proveedor y 8 Directorio de finanzas. Cada evidencia debería mostrar usuario/rol, petición, resultado HTTP y la fila correspondiente de auditoría.

La consola visual permite iniciar sesión, consultar los expedientes visibles, crear un borrador, aprobar y asignar roles. Para capturar denegaciones ABAC que requieren contexto específico usa Postman y conserva el mismo token entre peticiones. `x-dispositivo` se selecciona en la barra de la consola o se envía como header; `x-hora-simulada` solo se acepta con `NODE_ENV=development`.

## Doce escenarios obligatorios

| # | Cuenta / acción | Petición sugerida | Resultado esperado |
|---:|---|---|---|
| 1 | `luz.finanzas` consulta su área | `GET /documentos/1` | 200, Guía de rendición de viáticos |
| 2 | `eva.rrhh` consulta otro departamento | `GET /documentos/2` | 403, regla `AREA` |
| 3 | `sol.supervision` aprueba una compra pendiente | `POST /documentos/2/aprobar` | 200; estado APROBADO |
| 4 | `luz.finanzas` intenta aprobar | `POST /documentos/2/aprobar` | 403, permiso RBAC `APROBAR_DOCUMENTO` |
| 5 | `luz.finanzas` nivel 2 consulta nivel 4 | `GET /documentos/3` | 403, regla `NIVEL` |
| 6 | `mateo.gerencia` elimina un borrador de su área | `DELETE /documentos/6` | 200 y evento permitido |
| 7 | `omar.auditoria` intenta editar | `PUT /documentos/2` | 403, permiso RBAC `MODIFICAR_DOCUMENTO` |
| 8 | Administración desactiva a Nora y ella intenta entrar | `PUT /usuarios/8` con `{ "estado":"INACTIVO" }`; luego `POST /auth/login` | 403 y evento `CUENTA` |
| 9 | `mateo.gerencia` consulta nivel 4 fuera de hora | `GET /documentos/3`, `x-dispositivo: CORPORATIVO`, `x-hora-simulada: 22:15` | 403, regla `HORARIO` |
| 10 | `mateo.gerencia` consulta nivel 4 desde equipo personal | `GET /documentos/3`, `x-dispositivo: PERSONAL`, `x-hora-simulada: 11:30` | 403, regla `EQUIPO` |
| 11 | `visita` consulta documento público | `GET /documentos/1` | 200, publicación de nivel 1 |
| 12 | `visita` consulta un documento confidencial | `GET /documentos/3` | 403, `NIVEL` o `VISITA` según el primer incumplimiento |

Para el escenario 8 cambia el estado con el token `ADMINISTRADOR`. Si ya se asignó un rol diferente a Nora durante la presentación, selecciona a otra cuenta activa y anota el ID que entrega `GET /usuarios`.

Los escenarios 8 y 16 cambian los datos de Nora; ejecuta el 13 antes de ellos. Después del escenario 8, vuelve a activar la cuenta desde **Personas**. Ejecuta el 16 al final o devuelve el rol de Nora a `EMPLEADO` para conservar las condiciones iniciales. El escenario 6 elimina el expediente 6 y debe ejecutarse después de capturar cualquier consulta que necesites de esa fila.

## Cinco casos propios

| # | Cuenta / acción | Petición sugerida | Qué demuestra |
|---:|---|---|---|
| 13 | `nora.finanzas` intenta editar un expediente de Luz | `PUT /documentos/2` con `{ "titulo":"Cambio no autorizado" }` | Pasa RBAC y área, pero ABAC niega por `DUENO`. |
| 14 | `mateo.gerencia` consulta el convenio de Chile | `GET /documentos/7` | Rechazo por diferencia de país (`PAIS`). |
| 15 | `visita` consulta un documento interno publicado | `GET /documentos/8` | Rechazo al invitado por nivel mayor a 1 (`NIVEL`). |
| 16 | `ines.admin` cambia el rol de Nora a `SUPERVISOR` | `PATCH /usuarios/8/rol` con `{ "rol_id": 3 }` en una instalación recién importada | Acredita que solo un token con `ASIGNAR_ROLES` asigna roles; revisa el evento `ASSIGN_ROLE`. |
| 17 | Consultar una ruta protegida sin token | `GET /documentos/1` sin `Authorization` | 401 y evento de autenticación denegada con actor nulo. |

## Secuencia Postman

1. `POST /auth/login` con JSON `{ "correo":"ines.admin@techcorp.test", "password":"Segura2026!" }`; copia `token`.
2. En las demás solicitudes usa `Authorization: Bearer <token>` y `Content-Type: application/json`.
3. Para simular dispositivos agrega `x-dispositivo: PERSONAL` o `x-dispositivo: CORPORATIVO`.
4. Para variar hora en local agrega `x-hora-simulada: 22:15` o `11:30`.
5. Revisa `GET /auditoria` con cuenta Administrador, Gerente o Auditor. Guarda las capturas de las respuestas y de su motivo.
