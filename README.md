# 🔐 SecureDocs — GLAB-S06: RBAC y ABAC

Sistema web para la gestión segura de documentos, desarrollado como parte del laboratorio **GLAB-S06**, implementando mecanismos de **autenticación, autorización RBAC y control de acceso basado en atributos (ABAC)**.

El proyecto incorpora una API REST con Node.js/Express, persistencia en base de datos, middleware de autenticación y autorización, motor de políticas ABAC, auditoría de operaciones, pruebas automatizadas y una interfaz web básica.

---

## 📌 Descripción

**SecureDocs** permite gestionar documentos aplicando controles de seguridad sobre las operaciones realizadas por los usuarios.

El sistema combina dos mecanismos principales:

- **RBAC (Role-Based Access Control):** controla los permisos según el rol del usuario.
- **ABAC (Attribute-Based Access Control):** permite tomar decisiones de autorización considerando atributos del usuario, recurso y contexto de la solicitud.

La autorización se realiza antes de ejecutar las operaciones protegidas, permitiendo controlar acciones como:

- Crear documentos.
- Consultar documentos.
- Actualizar documentos.
- Eliminar documentos.
- Administrar usuarios.
- Consultar registros de auditoría.

---

## 🎯 Objetivos

- Implementar autenticación de usuarios.
- Implementar autorización mediante **RBAC**.
- Implementar políticas de acceso mediante **ABAC**.
- Centralizar las decisiones de autorización mediante un motor de políticas.
- Registrar eventos relevantes en una bitácora de auditoría.
- Proteger las rutas de la API mediante middleware.
- Implementar pruebas automatizadas para las políticas de autorización.
- Documentar la arquitectura y el modelo de seguridad.
- Facilitar la ejecución del proyecto mediante Docker.

---

## 🛡️ Modelo de seguridad

### RBAC

El control basado en roles permite asociar permisos a diferentes perfiles de usuario.

Ejemplo conceptual:

| Rol | Capacidades |
|---|---|
| Administrador | Gestión de usuarios, documentos y auditoría |
| Editor | Gestión de documentos según sus permisos |
| Usuario | Consulta y operaciones permitidas sobre sus recursos |

La matriz detallada se encuentra en:

`docs/matriz-rbac.md`

---

### ABAC

El sistema utiliza atributos y contexto para determinar si una operación puede realizarse.

Entre los elementos considerados por las políticas se encuentran:

- Identidad del usuario.
- Rol.
- Propietario del recurso.
- Tipo de recurso.
- Acción solicitada.
- Estado del documento.
- Contexto de la solicitud.

Las políticas implementadas se encuentran documentadas en:

`docs/politicas-abac.md`

El motor encargado de evaluar estas condiciones se encuentra en:

`src/utils/policyEngine.js`

---

## 🧩 Arquitectura

El proyecto utiliza una arquitectura backend basada en capas:

```text
┌──────────────────────────────┐
│          Web Client          │
│        HTML / CSS / JS       │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│          REST API            │
│       Node.js / Express      │
└──────────────┬───────────────┘
               │
       ┌───────┴────────┐
       ▼                ▼
┌─────────────┐  ┌───────────────┐
│ Autenticación│  │ Autorización  │
│     JWT      │  │  RBAC + ABAC  │
└─────────────┘  └───────┬───────┘
                         │
                         ▼
                ┌────────────────┐
                │ Policy Engine  │
                └───────┬────────┘
                        │
                        ▼
                ┌────────────────┐
                │   Base datos   │
                └────────────────┘

                         │
                         ▼
                ┌────────────────┐
                │    Auditoría   │
                └────────────────┘

La documentación completa de arquitectura se encuentra en:

docs/arquitectura.md

📂 Estructura del proyecto
SecureDocs/
│
├── database/
│   └── securedocs_lab.sql
│
├── docs/
│   ├── arquitectura.md
│   ├── checklist-entrega.md
│   ├── guion-demostracion.md
│   ├── matriz-rbac.md
│   ├── modelo-datos.md
│   ├── politicas-abac.md
│   └── pruebas-automatizadas.md
│
├── postman/
│   └── SecureDocs.postman_collection.json
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── auditoriaController.js
│   │   ├── authController.js
│   │   ├── documentoController.js
│   │   └── usuarioController.js
│   │
│   ├── middlewares/
│   │   ├── auth.js
│   │   └── rbac.js
│   │
│   ├── routes/
│   │   ├── auditoria.routes.js
│   │   ├── auth.routes.js
│   │   ├── documentos.routes.js
│   │   └── usuarios.routes.js
│   │
│   ├── utils/
│   │   ├── asyncHandler.js
│   │   ├── auditoria.js
│   │   ├── contexto.js
│   │   └── policyEngine.js
│   │
│   └── server.js
│
├── tests/
│   └── policyEngine.test.js
│
├── web/
│   ├── app.js
│   ├── index.html
│   └── styles.css
│
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
⚙️ Tecnologías
Node.js
Express
JavaScript
SQL
JWT
RBAC
ABAC
Docker
Docker Compose
Jest
Postman
HTML5
CSS3
🚀 Instalación
1. Clonar el repositorio
git clone https://github.com/saraisoto-crypto/SecureDocs.git
cd SecureDocs
2. Instalar dependencias
npm install
3. Configurar variables de entorno

Crear el archivo .env a partir de .env.example:

cp .env.example .env

En Windows PowerShell:

Copy-Item .env.example .env

Configurar las variables necesarias según el entorno local.

🐳 Ejecución con Docker

El proyecto incluye:

Dockerfile
docker-compose.yml

Para iniciar los servicios:

docker compose up --build

Para ejecutar en segundo plano:

docker compose up --build -d

Para detener los servicios:

docker compose down
▶️ Ejecución local

Para iniciar el servidor:

npm start

El puerto utilizado dependerá de la configuración definida en .env.

Una vez iniciado el servidor, se puede acceder a la aplicación web desde el navegador utilizando la URL configurada para el entorno local.

🧪 Pruebas automatizadas

El proyecto incluye pruebas automatizadas relacionadas con el motor de políticas ABAC.

Archivo principal:

tests/policyEngine.test.js

Ejecutar las pruebas con:

npm test

Importante: el comando correcto es npm test, escrito en minúsculas.

También se incluye documentación adicional sobre las pruebas en:

docs/pruebas-automatizadas.md
📮 Postman

Se incluye una colección de Postman para probar los endpoints de la API:

postman/SecureDocs.postman_collection.json

La colección permite realizar pruebas sobre las operaciones principales de autenticación, usuarios, documentos y auditoría.

📊 Auditoría

SecureDocs incorpora un mecanismo de auditoría para registrar operaciones relevantes realizadas dentro del sistema.

Los componentes relacionados se encuentran en:

src/controllers/auditoriaController.js
src/utils/auditoria.js
src/routes/auditoria.routes.js

Esto permite mantener trazabilidad de las operaciones protegidas y facilita la revisión de eventos de seguridad.

🔑 Componentes de seguridad
Componente	Función
auth.js	Autenticación y validación de identidad
rbac.js	Control de acceso basado en roles
policyEngine.js	Evaluación de políticas ABAC
contexto.js	Construcción del contexto de autorización
auditoria.js	Registro de eventos de seguridad
auditoriaController.js	Gestión de consultas de auditoría
📚 Documentación

La documentación técnica se encuentra dentro de la carpeta:

docs/

Incluye:

Arquitectura del sistema.
Modelo de datos.
Matriz RBAC.
Políticas ABAC.
Pruebas automatizadas.
Checklist de entrega.
Guion para la demostración.
📁 Material complementario

Material adicional relacionado con el laboratorio:

👉 Google Drive:

https://drive.google.com/drive/folders/1_HlNFmtePQrfXOcjZ50mF7PmfE0W8S_e?usp=sharing

🎥 Demostración

El proyecto cuenta con un guion de demostración ubicado en:

docs/guion-demostracion.md

Este documento permite seguir una secuencia de demostración de:

Inicio del sistema.
Autenticación.
Validación de roles.
Aplicación de políticas ABAC.
Acceso permitido.
Acceso denegado.
Registro de auditoría.
Ejecución de pruebas.
✅ Checklist de entrega

El checklist de los componentes implementados se encuentra en:

docs/checklist-entrega.md
👩‍💻 Autora

Sarai Soto

Proyecto académico:

SecureDocs — GLAB-S06: RBAC y ABAC

Repositorio:

https://github.com/saraisoto-crypto/SecureDocs
