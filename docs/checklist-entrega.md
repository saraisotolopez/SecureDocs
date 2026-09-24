# Checklist de entrega · GLAB-S06

Marca cada punto cuando lo tengas. Los nueve primeros son los entregables que pide la guía (sección 17).

| # | Entregable de la guía | Dónde está / cómo obtenerlo | Listo |
|---:|---|---|:---:|
| 1 | Código fuente | Carpeta `src/`, `web/`, `tests/` | ☐ |
| 2 | Repositorio Git | `git init`, commits por avance y subir a GitHub/GitLab (sin `.env` ni `node_modules`) | ☐ |
| 3 | README con instalación | `README.md` (incluye XAMPP y Docker) | ☐ |
| 4 | Diagrama de arquitectura | `docs/arquitectura.md` → exportar el Mermaid a PNG en https://mermaid.live | ☐ |
| 5 | Modelo de base de datos | `docs/modelo-datos.md` → exportar a PNG; o captura del Diseñador de phpMyAdmin | ☐ |
| 6 | Matriz RBAC | `docs/matriz-rbac.md` | ☐ |
| 7 | Matriz ABAC | `docs/politicas-abac.md` | ☐ |
| 8 | Evidencias de casos de prueba | Ver lista de capturas abajo | ☐ |
| 9 | Registro de auditoría | Captura de `GET /auditoria` y de la pestaña **Bitácora** | ☐ |
| 10 | Video o demostración | Seguir `docs/guion-demostracion.md` (5-7 min) | ☐ |

## Capturas sugeridas (nómbralas así para ordenarlas)

**Base de datos**
- `01-phpmyadmin-tablas.png` — las 8+ tablas de la base.
- `02-phpmyadmin-usuarios.png` — tabla `usuario` con roles y estados.
- `03-phpmyadmin-rol-permiso.png` — la matriz RBAC cargada.

**Aplicación**
- `04-login.png` — pantalla de ingreso.
- `05-consola-admin.png` — expedientes vistos como administradora.
- `06-consola-empleada.png` — expedientes vistos como Luz (menos filas que el admin).
- `07-personas-asignar-rol.png` — módulo Personas.

**Pruebas (Postman → Collection Runner, todo verde)**
- `08-runner-obligatorios.png` — carpeta "Casos obligatorios (1-12)".
- `09-runner-propios.png` — carpeta "Casos propios (13-17)".
- `10-caso02-denegado-area.png`, `11-caso04-denegado-rbac.png`, `12-caso05-denegado-nivel.png`,
  `13-caso09-denegado-horario.png`, `14-caso10-denegado-equipo.png`, `15-caso12-denegado-invitado.png` —
  una por cada denegación, mostrando el JSON con el `error` (el motivo).
- `16-caso01-permitido.png`, `17-caso03-aprobar.png` — permitidos.

**Auditoría**
- `18-bitacora-postman.png` — respuesta de `GET /auditoria`.
- `19-bitacora-web.png` — pestaña Bitácora con DENEGADO / PERMITIDO.

**Pruebas automatizadas**
- `20-npm-test.png` — `npm test` con 10 de 10 aprobadas.

**Docker (opcional)**
- `21-docker-compose-ps.png` — `docker compose ps` con 3 contenedores.
- `22-docker-web.png` — `http://localhost:3000` funcionando.

## Orden recomendado para no romper los datos

1. Importar la base (o `docker compose up`) → base limpia.
2. Postman: carpeta **00 · Login**.
3. Carpeta **Casos obligatorios** en orden (el 03 y el 06 se ejecutan una sola vez).
4. Carpeta **Casos propios** y **Extras**.
5. Carpeta **Auditoría** al final, para que la bitácora ya tenga todos los eventos.
6. Para repetir todo: volver a importar la base (`docker compose down -v && docker compose up -d`).
