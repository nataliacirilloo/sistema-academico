# Sistema Académico

Aplicación web para seguir el avance de una carrera universitaria materia por materia: estados, correlativas, notas y promedios. Se puede usar sin cuenta (modo invitado) o con una cuenta propia que guarda el progreso de varias carreras.

## Funcionalidades

- **Planes precargados** con materias, cuatrimestres y correlativas listos para usar en un clic. Hoy incluye Ingeniería en Sistemas Informáticos (UAI, Plan T109) y la Licenciatura en Gestión de Tecnología Informática (UAI, Plan T7-17).
- **Importación desde Excel** para cualquier otra carrera, con una plantilla descargable que tiene el formato exacto del importador. Al reimportar se actualizan las materias por código y se conservan los estados y las notas.
- **Motor de correlativas**: una materia queda `BLOQUEADA` hasta que se aprueban todas sus correlativas, y pasa a `PENDIENTE` sola cuando eso ocurre.
- **Notas del 1 al 10** con promedio con y sin aplazos. La nota mínima de aprobación es configurable.
- **¿Qué puedo cursar?**: lista las materias habilitadas agrupadas por cuatrimestre y destaca las que destraban más materias a futuro (los cuellos de botella del plan).
- **Modo invitado** (`/demo`): permite probar un plan sin registrarse, con el progreso guardado en `localStorage`. Al crear una cuenta o iniciar sesión, ese progreso se migra a la cuenta.
- **Tarjeta para compartir**: genera una imagen PNG de 1080 × 1920 para historias, con porcentaje de avance, materias aprobadas y el promedio de forma opcional.
- **Páginas públicas indexables** por carrera (`/planes/:slug`), además de Política de privacidad (`/privacidad`) y Términos de uso (`/terminos`).
- **Espacios publicitarios** opcionales que reservan su altura (sin layout shift), desactivados por defecto.
- **Multiusuario**: cada persona ve y modifica solo sus carreras.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | Java 17, Spring Boot 3.2, Spring Security 6 con JWT (jjwt), Spring Data JPA / Hibernate, Apache POI, Lombok |
| Base de datos | MySQL 8 |
| Frontend | React 19, Vite 7, React Router 7, Axios, Recharts, lucide-react |
| Tests | JUnit 5, Mockito, MockMvc (integración contra MySQL) |

## Requisitos

- JDK 17 o superior. Maven se incluye con el wrapper `mvnw`.
- MySQL 8 en `localhost:3306`. Las bases se crean solas si no existen.
- Node.js 20 o superior.

## Configuración

### Backend

Copiá `.env.example` como `.env` en la raíz y completá los valores. El archivo no se versiona, y las variables de entorno del sistema tienen prioridad sobre él.

| Variable | Default | Descripción |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/sistema_academico?...` | URL JDBC |
| `DB_USERNAME` | `root` | Usuario de MySQL |
| `DB_PASSWORD` | vacío | Contraseña de MySQL |
| `JWT_SECRET` | valor de desarrollo | Firma de los tokens; en producción, un valor aleatorio de al menos 32 caracteres |
| `JWT_EXPIRATION_MS` | `86400000` | Vigencia del token (24 h) |
| `SERVER_PORT` | `8081` | Puerto del backend |
| `NOTA_MINIMA_APROBACION` | `4` | Nota desde la que una materia cuenta como aprobada |
| `JPA_SHOW_SQL` | `true` | Log de las consultas SQL |

### Frontend

Copiá `frontend/.env.example` como `frontend/.env` si necesitás cambiar algo.

| Variable | Default | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8081` | URL del backend |
| `VITE_SITE_URL` | origen actual | URL que aparece al pie de la tarjeta para compartir |
| `VITE_CONTACT_EMAIL` | vacío | Email de contacto de las páginas legales |
| `VITE_ENABLE_ADS` | `false` | Con `true` se muestran los espacios publicitarios |
| `VITE_ADS_PROVIDER` | `auspiciantes` | `adsense` o `auspiciantes` (banners propios de `src/config/auspiciantes.js`) |
| `VITE_ADSENSE_CLIENT` | vacío | ID de publicador de AdSense (`ca-pub-…`) |
| `VITE_ADSENSE_SLOT_<UBICACION>` | vacío | Bloque de anuncios por ubicación: `LANDING`, `SIDEBAR`, `DASHBOARD`, `DEMO` |

## Cómo correrlo

```bash
# Backend: http://localhost:8081
./mvnw spring-boot:run

# Frontend: http://localhost:5173
cd frontend
npm install
npm run dev
```

## Tests y verificación

```bash
./mvnw test          # usa la base sistema_academico_test (no toca la de desarrollo)
cd frontend
npm run lint
npm run build
```

La base de los tests se puede cambiar con `TEST_DB_URL`.

## Formato del Excel

El importador lee la **primera hoja**. La fila 1 es el encabezado y cada fila siguiente es una materia:

| A | B | C | D | E |
|---|---|---|---|---|
| **Año** | **Cuatrimestre** | **Código** | **Materia** | **Correlativas** |
| `1` | `1` | `101` | Análisis Matemático I | `-` |
| `1` | `2` | `103` | Análisis Matemático II | `101` |
| `2` | `Anual` | `201` | Inglés Técnico | `-` |
| `2` | `1` | `202` | Estructuras de Datos | `102, 104` |

- **Año**: entero desde 1.
- **Cuatrimestre**: `1`, `2` o `Anual`. Si está vacío, también se toma como anual.
- **Código**: único dentro del plan. Conviene cargarlo como texto para conservar los ceros a la izquierda.
- **Correlativas**: códigos separados por coma o punto y coma; `-` o vacío si no tiene. Las que no existen en el plan se ignoran y se informan como advertencia.

Hay dos formas de obtener una plantilla:

- Descargarla desde la app (`GET /api/planes/plantilla-excel`).
- Generar un ejemplo con `python generate_excel.py`, que requiere `openpyxl`.

## Planes precargados

Cada plan es un JSON en `src/main/resources/planes/` con este formato:

```json
{
  "slug": "ingenieria-sistemas-informaticos-uai",
  "nombre": "Ingeniería en Sistemas Informáticos",
  "universidad": "Universidad Abierta Interamericana",
  "sigla": "UAI",
  "plan": "Plan T109",
  "titulo": "Ingeniero en Sistemas Informáticos",
  "tituloIntermedio": "Analista de Sistemas Informáticos",
  "duracionAnios": 5,
  "descripcion": "…",
  "fuente": "https://…",
  "notas": ["…"],
  "materias": [
    { "codigo": "01", "nombre": "Programación Estructurada", "anio": 1, "cuatrimestre": 1, "correlativas": [] }
  ]
}
```

Al arrancar, el backend valida todos los planes: slugs, códigos únicos, correlativas existentes y ausencia de ciclos. Si un JSON tiene errores, la aplicación no arranca, en lugar de mostrar datos incorrectos. Cada plan cita su fuente oficial, y en `notas` se registra cualquier dato que la universidad no publica.

## API

Los endpoints marcados como públicos no requieren token. El resto espera `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Público. Devuelve el JWT |
| GET | `/api/planes-base` | Público. Catálogo de planes precargados |
| GET | `/api/planes-base/{slug}` | Público. Plan completo con materias y correlativas |
| POST | `/api/planes-base/{slug}/importar` | Agrega el plan a la cuenta; cuerpo opcional `{ "progreso": [{ "codigo", "estado", "nota" }] }` |
| GET | `/api/planes/plantilla-excel` | Público. Plantilla `.xlsx` del importador |
| POST | `/api/plan/upload` | Importa un Excel (`file`, y `carrera` opcional) |
| GET | `/api/carreras` | Carreras del usuario |
| GET | `/api/materias?carreraId=` | Materias con estado, nota y correlativas |
| GET | `/api/materias/dashboard?carreraId=` | Avance, conteo por estado y promedios |
| PATCH | `/api/materias/{id}` | Actualiza estado y/o nota |
| DELETE | `/api/materias/{id}` | Elimina una materia |

Los errores siguen el formato ProblemDetail (RFC 7807), con el mensaje para el usuario en `detail`.

## Estructura

```
src/main/java/.../sistemaacademico
  controller/   endpoints REST
  service/      reglas de negocio (correlativas, importación, planes, plantilla)
  entity/       modelo JPA
  dto/          contratos de la API
  security/     JWT y configuración de Spring Security
  exception/    manejo centralizado de errores
src/main/resources/planes/   planes precargados (JSON)
frontend/src
  pages/        landing, planes públicos, modo invitado, panel y legales
  components/   UI, layout, panel, materias y espacios publicitarios
  utils/        motor de correlativas del modo invitado y tarjeta para compartir
  services/     cliente HTTP, sesión y progreso del invitado
```
