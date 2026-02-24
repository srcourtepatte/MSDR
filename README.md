# Chat History Server (Node + Express + MongoDB)

Basic Node server for storing chat message history using Express and MongoDB (via Mongoose).

## Setup

1. Install dependencies:

```bash
cd c:\Code\MSDR
npm install
```

2. Create a `.env` file in /backend/src:

Edit `MONGODB_URI` with your MongoDB cluster connection string.

## Running the server

```bash
npm start
```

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
