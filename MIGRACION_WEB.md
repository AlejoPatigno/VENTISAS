# Venti S.A.S - Migracion Web

## Decision de arquitectura

La aplicacion no puede desplegarse completa solo en GitHub Pages, porque GitHub Pages sirve archivos estaticos y este sistema necesita backend para login, Prisma, PostgreSQL, envio de correos y generacion de PDF.

La ruta recomendada queda asi:

- GitHub: repositorio del codigo.
- Railway o Render: backend Node.js + Express.
- PostgreSQL: base de datos administrada, por ejemplo Supabase, Railway Postgres o Render Postgres.
- Frontend: puede servirse desde el mismo backend Express o, si se quiere separar, desde GitHub Pages apuntando al dominio del backend con `CORS_ORIGIN`.

## Imagenes sin Cloudinary

El flujo principal ya no guarda archivos en `uploads/`. Las fotos se redimensionan en el navegador, se envian al backend como `data:image/jpeg;base64,...`, se usan para construir el PDF y luego se eliminan del registro de evidencias tras generar la descarga. Esto permite que el PDF se descargue con evidencias incrustadas sin almacenamiento externo permanente.

Este enfoque es suficiente si cada reporte tiene pocas imagenes. Si luego suben muchas fotos por reporte o fotos de muy alta resolucion, conviene volver a evaluar Cloudinary/S3 para no inflar la base de datos.

## Variables necesarias

Copiar `backend/.env.example` como referencia y configurar las variables reales en el panel del proveedor, no en GitHub:

- `DATABASE_URL`
- `JWT_SECRET`
- `CORS_ORIGIN`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASS`
- `GOOGLE_FORM_URL`

Para crear el primer administrador en produccion:

- `SEED_ADMIN=true`
- `ADMIN_PASSWORD=<password-seguro>`

Despues del primer arranque, volver a dejar `SEED_ADMIN=false`.

## Despliegue recomendado

1. Crear repositorio en GitHub y subir el codigo sin `.env`, `node_modules`, `dist`, ejecutables ni base SQLite.
2. Crear PostgreSQL en Supabase/Railway/Render.
3. Configurar `DATABASE_URL` y demas variables en Railway/Render.
4. Desplegar desde `backend/`.
5. Ejecutar `npm run migrate:deploy` antes del arranque. En Railway ya queda en `railway.json`.
6. Probar `/api/health`, registro/login, creacion de reporte y descarga de PDF.

## Render

El archivo `render.yaml` en la raiz define un servicio web con:

- `rootDir: backend`
- `buildCommand: npm ci`
- `preDeployCommand: npm run migrate:deploy`
- `startCommand: npm start`
- `healthCheckPath: /api/health`

En Render, crear el Blueprint desde el repositorio y completar las variables marcadas con `sync: false`.

## Comprobar Supabase

Desde `backend/`, con `DATABASE_URL` apuntando a Supabase:

```bash
npm run db:check
```

Si la conexion esta bien, el comando imprime la base de datos, usuario y version de PostgreSQL sin mostrar la contrasena.
