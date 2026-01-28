# SocialHub Backend (API)

TypeScript/Express API for the SocialHub app. Provides auth, posts, profiles, notifications, and file uploads.

## Tech Stack

- Node.js + Express
- TypeScript
- MongoDB + Mongoose
- JWT auth
- Zod validation
- Multer file uploads

## Requirements

- Node.js 18+ (recommended)
- MongoDB connection string (Atlas or local)

## Setup

```bash
npm install
```

Create a `.env` file in `backend/`:

```bash
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

## Run

```bash
# dev (ts-node-dev)
npm run dev

# build (tsc -> dist/)
npm run build

# run compiled server
npm run start
```

The server runs on `http://localhost:5000` by default.

## Auth

Protected routes require:

```
Authorization: Bearer <token>
```

## Uploads

- Uploaded files are stored in `backend/uploads/`.
- Files are served statically at `GET /uploads/<filename>`.

## API Routes

Base path: `/api`

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (protected)

### Posts

- `GET /api/posts?page=<number>` (protected)
- `GET /api/posts/user/:userId?page=<number>` (protected)
- `POST /api/posts` (protected, `multipart/form-data`, field: `media` up to 5 files)
- `DELETE /api/posts/:id` (protected)
- `POST /api/posts/:id/like` (protected)
- `GET /api/posts/:postId/comments` (protected)
- `POST /api/posts/:postId/comments` (protected)

### Profile

- `GET /api/profile/:userId` (protected)
- `PATCH /api/profile/update` (protected, `multipart/form-data`, fields: `avatar`, `coverPhoto`)
- `POST /api/profile/:userId/follow` (protected)

### Notifications

- `GET /api/notifications?page=<number>` (protected)
- `PUT /api/notifications/:id/read` (protected)
- `PUT /api/notifications/read-all` (protected)

## Response Shape

Most endpoints return:

```json
{ "success": true, "data": {}, "message": "optional" }
```

Errors return:

```json
{ "success": false, "message": "..." }
```

## Demo Video

https://drive.google.com/file/d/1AW66PMPUYgKKK_ETGtuV6IimWsr6bxrz/view?usp=sharing
