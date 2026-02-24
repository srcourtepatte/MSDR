# Chat History Server (Node + Express + MongoDB)

Basic Node server for storing chat message history using Express and MongoDB (via Mongoose).

## Setup

1. Install dependencies:

```bash
cd c:\\Code\\MSDR
npm install
```

2. Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Edit `MONGODB_URI` with your MongoDB cluster connection string.

## Running the server

```bash
npm start
```

The server defaults to `PORT=4000` (configurable via `.env`).

## API

- `GET /health`  
  Basic health check.

### Users

- `GET /api/users?limit=50&skip=0`  
  List users (newest first).

- `POST /api/users`  
  Create a user. Body: `{ "displayName": "Alice", "email": "alice@example.com", "avatarUrl": "https://...", "metadata": {} }` (only `displayName` required).

- `GET /api/users/:userId`  
  Get one user by id.

### Chat rooms

- `GET /api/rooms?limit=50&skip=0`  
  List chat rooms (recent first), with `createdBy` and `memberIds` populated.

- `POST /api/rooms`  
  Create a room. Body: `{ "name": "General", "description": "...", "memberIds": ["userId1", "userId2"], "createdBy": "userId", "metadata": {} }` (only `name` required).

- `GET /api/rooms/:roomId`  
  Get one room by id (populated).

- `GET /api/rooms/:roomId/messages?limit=50&before=<ISO timestamp>`  
  Fetch messages for a room (paginated backward in time with `before`).

- `DELETE /api/rooms/:roomId/messages`  
  Delete all messages in a given room (use carefully).

### Messages

- `POST /api/messages`  
  Create a new message. Use a room’s `_id` as `roomId` and a user’s `_id` as `senderId` to link to User and ChatRoom.

  JSON body:

  ```json
  {
    "roomId": "<ChatRoom _id>",
    "senderId": "<User _id>",
    "senderName": "Alice",
    "content": "Hello world",
    "metadata": { "foo": "bar" }
  }
  ```

## Schemas

### User

- `displayName` (String, required)
- `email` (String, optional, indexed)
- `avatarUrl` (String, optional)
- `metadata` (Object, optional)
- `createdAt` / `updatedAt` (timestamps)

### ChatRoom

- `name` (String, required)
- `description` (String, optional)
- `memberIds` (Array of ObjectId ref User)
- `createdBy` (ObjectId ref User, optional)
- `metadata` (Object, optional)
- `createdAt` / `updatedAt` (timestamps)

### Message

- `roomId` (String, required, indexed) – use ChatRoom `_id`
- `senderId` (String, required) – use User `_id`
- `senderName` (String, optional)
- `content` (String, required)
- `metadata` (Object, optional)
- `createdAt` / `updatedAt` (timestamps)

## Frontend (Vue.js)

A simple Vue 3 app in `frontend/` lets users log in (by display name) and enter chat rooms.

1. Start the backend (e.g. from `backend`: `node src/server.js` or `npm start`).
2. Install and run the frontend:

```bash
cd frontend
npm install
npm run dev
```

3. Open http://localhost:5173. Enter a display name to “log in,” then create or open a room and send messages. The dev server proxies `/api` to the backend on port 4000.
