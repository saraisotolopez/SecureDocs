# Pruebas automatizadas

El proyecto usa el ejecutor de pruebas integrado de Node.js (`node:test`), por lo que no hace falta instalar Jest ni otra librería adicional.

## Ejecutar

```bash
npm test
```

Las pruebas están en `tests/policyEngine.test.js` y cubren 10 decisiones del motor ABAC:

1. empleado activo de la misma área y nivel suficiente;
2. empleado de otra área;
3. nivel de seguridad insuficiente;
4. modificación de un expediente ajeno;
5. gerente modificando un expediente ajeno;
6. consulta de nivel alto fuera del horario;
7. consulta sensible desde dispositivo personal;
8. países distintos;
9. cuenta inactiva;
10. restricción del invitado a material externo publicado de nivel 1.

Estas pruebas son unitarias: no requieren MySQL porque ejercitan directamente el motor de políticas. Los escenarios completos de JWT + RBAC + ABAC deben demostrarse con la API y la base de datos levantadas.
