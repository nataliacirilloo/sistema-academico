# Eska

Seguí tu carrera universitaria materia por materia: correlativas, promedio y avance en un solo lugar.

**[Probala en eska-zeta.vercel.app](https://eska-zeta.vercel.app)**

## Qué hace

- Carga tu plan: planes verificados, Excel o búsqueda con Gemini
- Calcula qué materias podés cursar según las correlativas
- Muestra tu promedio y tu avance por año
- Arma tus horarios y marca superposiciones
- Genera una imagen para compartir tu avance

## Stack

- **Backend:** Java 17, Spring Boot 3, Spring Security + JWT, JPA/Hibernate, MySQL, Apache POI
- **Frontend:** React 19, Vite, Recharts
- **Integraciones:** Google Sign-In y Gemini API
- **Deploy:** Docker, Railway y Vercel

## Cómo correrlo

Necesitás JDK 17, MySQL 8 y Node 20. Copiá `.env.example` como `.env` y completá los valores.

```bash
# Backend: http://localhost:8081
./mvnw spring-boot:run

# Frontend: http://localhost:5173
cd frontend
npm install
npm run dev
```

Las variables de configuración están en `.env.example` y `frontend/.env.example`.
