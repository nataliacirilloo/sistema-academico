# Eska

Eska es una aplicación web para seguir el avance de una carrera universitaria materia por materia: estados, correlativas, notas y promedios. Se ingresa con email y contraseña o con Google, y cada cuenta guarda el progreso de varias carreras.

## Funcionalidades

- **Planes verificados** con materias, cuatrimestres y correlativas listos para usar en un clic. Hoy incluye Ingeniería en Sistemas Informáticos (UAI, Plan T1-23) y la Licenciatura en Gestión de Tecnología Informática (UAI, Plan T7-17).
- **Buscador de planes con IA** (Google Gemini): encuentra el plan de cualquier carrera y universidad en la web oficial, o lo lee del PDF que publica la facultad. El resultado se valida, se muestra para revisarlo y queda en un catálogo compartido para que nadie repita la consulta. Cada usuario tiene un límite diario de consultas.
- **Importación desde Excel** para cualquier otra carrera, con una plantilla descargable que tiene el formato exacto del importador. Al reimportar se actualizan las materias por código y se conservan los estados y las notas.
- **Estados de cursada**: `APROBADA` (final aprobado, única con nota), `CURSADA_APROBADA` (regular, falta el final), `CURSANDO`, `RECUPERATORIO`, `RENDIR_LIBRE`, `PROXIMO_CUATRIMESTRE`, y dos calculados: `HABILITADA` y `BLOQUEADA`.
- **Motor de correlativas**: una materia queda `HABILITADA` cuando todas sus correlativas están regularizadas o aprobadas, y `BLOQUEADA` mientras falte alguna. Para aprobarla, las correlativas tienen que estar aprobadas.
- **Notas del 1 al 10** solo en materias aprobadas, con promedio. La nota mínima de aprobación es configurable.
- **Horarios**: bloques semanales (día, hora y comisión) para las materias en curso o planificadas, en una grilla de lunes a sábado que marca las superposiciones.
- **¿Qué puedo cursar?**: lista las materias habilitadas agrupadas por cuatrimestre y destaca las que destraban más materias a futuro (los cuellos de botella del plan).
- **Ingreso con Google** además de email y contraseña. Todo el panel requiere sesión.
- **Tarjeta para compartir**: genera una imagen PNG de 1080 × 1920 para historias, con las materias aprobadas del año elegido, el porcentaje de avance y el promedio de forma opcional.
- **Páginas públicas indexables** por carrera (`/planes/:slug`), además de Política de privacidad (`/privacidad`) y Términos de uso (`/terminos`).
- **Espacios publicitarios** opcionales que reservan su altura (sin layout shift), desactivados por defecto.
- **Multiusuario**: cada persona ve y modifica solo sus carreras.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | Java 17, Spring Boot 3.2, Spring Security 6 con JWT (jjwt), Spring Data JPA / Hibernate, Apache POI, Lombok |
| IA | API de Google Gemini (`gemini-2.5-flash`) vía REST, con Structured Outputs y Google Search |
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
| `PORT` / `SERVER_PORT` | `8081` | Puerto del backend (`PORT` lo define el hosting y tiene prioridad) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Orígenes del frontend habilitados, separados por coma |
| `NOTA_MINIMA_APROBACION` | `4` | Nota desde la que una materia cuenta como aprobada |
| `JPA_SHOW_SQL` | `true` | Log de las consultas SQL |
| `GEMINI_API_KEY` | vacío | Clave de Google AI Studio. Sin clave, el buscador con IA queda desactivado y el catálogo sigue funcionando |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Modelo de Gemini |
| `IA_LIMITE_DIARIO` | `5` | Consultas con IA por usuario y por día (las que salen del catálogo no cuentan) |
| `IA_ZONA_HORARIA` | `America/Argentina/Buenos_Aires` | Zona horaria en la que se reinicia el límite diario |
| `GOOGLE_CLIENT_ID` | vacío | Client ID de OAuth de Google. Sin él, `POST /api/auth/google` responde 503 |

### Frontend

Copiá `frontend/.env.example` como `frontend/.env` si necesitás cambiar algo.

| Variable | Default | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8081` | URL del backend |
| `VITE_GOOGLE_CLIENT_ID` | vacío | Mismo client ID que el backend. Sin él no se muestra el botón de Google |
| `VITE_CONTACT_EMAIL` | vacío | Email de contacto de las páginas legales |
| `VITE_ENABLE_ADS` | `false` | Con `true` se muestran los espacios publicitarios |
| `VITE_ADS_PROVIDER` | `auspiciantes` | `adsense` o `auspiciantes` (banners propios de `src/config/auspiciantes.js`) |
| `VITE_ADSENSE_CLIENT` | vacío | ID de publicador de AdSense (`ca-pub-…`) |
| `VITE_ADSENSE_SLOT_<UBICACION>` | vacío | Bloque de anuncios por ubicación: `LANDING`, `SIDEBAR`, `DASHBOARD` |

## Cómo correrlo

```bash
# Backend: http://localhost:8081
./mvnw spring-boot:run

# Frontend: http://localhost:5173
cd frontend
npm install
npm run dev
```

## Producción

- **Backend:** el `Dockerfile` de la raíz compila con Maven y corre el jar sobre Java 17 (JRE). Definí `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `GOOGLE_CLIENT_ID` y `CORS_ALLOWED_ORIGINS` (la URL del frontend). `GET /api/health` responde `{"status":"UP"}`.
- **Frontend:** `frontend/` se despliega como sitio estático (`npm run build`); `vercel.json` redirige todas las rutas a `index.html`. Definí `VITE_API_URL` (URL pública del backend) y `VITE_GOOGLE_CLIENT_ID` antes del build.
- **Google:** agregá la URL del frontend en *Orígenes autorizados de JavaScript* del client ID de OAuth.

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
  "plan": "Plan T1-23",
  "titulo": "Ingeniero en Sistemas Informáticos",
  "tituloIntermedio": "Analista de Sistemas Informáticos",
  "duracionAnios": 5,
  "descripcion": "…",
  "fuente": "https://…",
  "notas": ["…"],
  "materias": [
    { "codigo": "01", "nombre": "Introducción a los Algoritmos y la Programación", "anio": 1, "cuatrimestre": 1, "correlativas": [] }
  ]
}
```

Al arrancar, el backend valida todos los planes: slugs, códigos únicos, correlativas existentes y ausencia de ciclos. Si un JSON tiene errores, la aplicación no arranca, en lugar de mostrar datos incorrectos. Cada plan cita su fuente oficial, y en `notas` se registra cualquier dato que la universidad no publica.

## Buscador de planes con IA

1. **Catálogo primero.** Antes de consultar a la IA se busca el plan en el catálogo compartido: por la misma búsqueda normalizada (sin tildes ni mayúsculas), por el nombre de la carrera y la universidad o su sigla, o por el hash SHA-256 del PDF. Lo que sale del catálogo no consume consultas.
2. **Búsqueda web.** Gemini busca el plan con Google Search y abre la página oficial (URL Context). Como `gemini-2.5-flash` no combina herramientas con Structured Outputs, se hace en dos pasos: primero transcribe el plan y después lo convierte al JSON del schema.
3. **PDF.** El PDF (hasta 10 MB) viaja en la misma petición (`inlineData`) y se pide la respuesta directamente con el schema.
4. **Validación.** La respuesta no se toma como válida: se recortan textos, se asignan códigos faltantes o repetidos, se resuelven correlativas escritas por nombre, se descartan las inexistentes y se cortan los ciclos. Cada corrección queda en las notas del plan, que se muestra con el aviso "Generado con IA".
5. **Corrección.** Cualquier plan del catálogo se descarga en Excel (`/api/planes-base/{slug}/excel`) con el formato del importador, para corregirlo y volver a subirlo.

La clave de Gemini viaja en el header `x-goog-api-key`, nunca en la URL ni en el frontend. En el plan gratuito de Google, el contenido enviado puede usarse para mejorar sus productos: no se envían datos personales, solo el nombre de la carrera o el PDF público del plan.

## API

Los endpoints marcados como públicos no requieren token. El resto espera `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Público. Devuelve el JWT |
| GET | `/api/planes-base?q=` | Público. Catálogo compartido (verificados y generados con IA); `q` filtra por carrera, universidad o sigla |
| GET | `/api/planes-base/{slug}` | Público. Plan completo con materias, correlativas y `origen` (`CURADO` o `IA`) |
| GET | `/api/planes-base/{slug}/excel` | Público. El plan en el formato del importador |
| POST | `/api/planes-base/{slug}/importar` | Agrega el plan a la cuenta; cuerpo opcional `{ "progreso": [{ "codigo", "estado", "nota" }] }` |
| GET | `/api/planes/plantilla-excel` | Público. Plantilla `.xlsx` del importador |
| GET | `/api/ia/estado` | Si la IA está habilitada y cuántas consultas le quedan hoy al usuario |
| POST | `/api/ia/planes/buscar` | `{ "universidad", "carrera" }`. Busca el plan (catálogo o IA). 429 si se agotó el límite diario, 503 si la IA no está disponible |
| POST | `/api/ia/planes/pdf` | Lee el plan desde un PDF (`file`, hasta 10 MB) |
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
  service/      reglas de negocio (correlativas, importación, catálogo, IA, plantilla)
  entity/       modelo JPA
  dto/          contratos de la API
  security/     JWT y configuración de Spring Security
  exception/    manejo centralizado de errores
src/main/resources/planes/   planes precargados (JSON)
frontend/src
  pages/        landing, planes públicos, ingreso, panel y legales
  components/   UI, layout, panel, materias y espacios publicitarios
  utils/        correlativas, horarios y tarjeta para compartir
  services/     cliente HTTP y sesión
```
