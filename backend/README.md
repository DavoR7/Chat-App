# Chat en tiempo real con arquitectura MVC

Backend de mensajería con API REST y Socket.IO. Tecnologías: JavaScript, Bun, Express 5, Socket.IO, PostgreSQL y Prisma 7.

## Requisitos

- Bun
- Docker con Compose
- Postman (para probar la API REST)

## Puesta en marcha

1. Instalar dependencias:

       bun install

2. Crear el archivo `.env` a partir del ejemplo y poner un `JWT_SECRET` aleatorio de al menos 32 caracteres:

       copy .env.example .env

3. Iniciar PostgreSQL (puerto 5433 en el equipo):

       docker compose up -d
       docker compose ps

4. Aplicar la migración y generar Prisma Client:

       bun run db:migrate --name init
       bun run db:generate

5. Iniciar el servidor:

       bun run dev

## Endpoints

| Método y ruta | Descripción |
|---|---|
| POST /api/auth/register | Registrar usuario |
| POST /api/auth/login | Iniciar sesión |
| GET /api/users | Listar usuarios |
| POST /api/conversations | Crear conversación |
| GET /api/conversations | Listar mis conversaciones |
| GET /api/conversations/:id/messages | Historial (limit, before) |
| POST /api/conversations/:id/messages | Enviar mensaje |
| GET /api/health | Estado de la base de datos |

## Probar el chat

Con el servidor activo, abrir una terminal por usuario. Cada uno necesita su token (del login) y el ID de la conversación:

    bun scripts/chat-client.js "TOKEN" "ID_CONVERSACION"

Escribir un mensaje y pulsar Enter. Los mensajes enviados por REST (Postman) también llegan al cliente conectado.

## Eventos Socket.IO

- `conversation:join`: unirse a una conversación (verifica pertenencia).
- `message:send`: enviar mensaje (responde con callback `{ ok, message }`).
- `message:new`: el servidor notifica un mensaje nuevo a los participantes.

## Estructura

- `prisma/`: modelos y migraciones.
- `src/routes`, `src/controllers`, `src/services`, `src/middlewares`: API REST.
- `src/sockets`: conexión y eventos del chat.
- `scripts/`: cliente de terminal para pruebas.