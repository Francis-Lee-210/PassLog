# Blog System API Specification

---

## Conventions

### Request/Response Format
- **Base URL**: `/api` (no `/v1`).
- **Content-Type**: JSON endpoints use `application/json`; uploads use `multipart/form-data`.
- **Timestamps**: ISO 8601 (UTC), e.g., `2025-10-23T08:30:00Z`.
- **Naming**: JSON fields use `camelCase`; DB may use `snake_case` internally.

### Unified Error Envelope
All errors follow this structure (paired with proper HTTP status):
```json
{
  "error": {
    "code": "VALIDATION_ERROR | AUTH_REQUIRED | FORBIDDEN | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL",
    "message": "human readable message",
    "details": { "field": "username" }
  }
}
```
Common statuses: 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict (e.g., username taken), 422 validation error.

### Pagination/Sorting/Filtering
- Query params: `page` (default 1), `pageSize` (default 10, max 50), `sort` (allow-list), `order` (`asc|desc`), and search `q`.
- Standard list response:
```json
{
  "data": [ /* items */ ],
  "pagination": { "page": 1, "pageSize": 10, "total": 123, "hasNext": true }
}
```

### Auth & Session
- **Session-Cookie (HTTP-only)**. On success, login returns `Set-Cookie: session=...; HttpOnly; SameSite=Lax` (omit `Secure` in dev).
- Client must send credentials: `fetch(url, { credentials: 'include' })`.
- Server must enable: `cors({ origin: ['http://localhost:5173'], credentials: true })`.
- When session is missing/expired: **401** + `AUTH_REQUIRED`.

### CORS & Security Tips
- Allow only trusted origins; use `credentials: true`; never `origin: '*'` with credentials.
- Passwords: **bcrypt** (hash + salt); never store plaintext.
- Input validation: recommend Yup; strip unknown fields; return **422** on failure.
- Rate limiting: `express-rate-limit` (optional bonus).
- Uploads: MIME whitelist, size limits; serve `uploads/` as read-only static files.

---

## Data Model (SQLite Draft)

- **users**(id, username*, passwordHash, realName, dob, bio, avatarUrl, isAdmin, createdAt)
- **articles**(id, authorId→users.id, title, contentHtml, coverUrl, createdAt, updatedAt)
- **comments**(id, articleId→articles.id, userId→users.id, parentId→comments.id NULL, content, createdAt)
- **article_likes**(userId→users.id, articleId→articles.id, **UNIQUE(userId, articleId)**)
- **uploads**(id, ownerId→users.id, fileUrl, fileType, createdAt)

> Cascades: deleting a user removes their articles/comments/likes/uploads; deleting an article removes its comments/likes (plus optional cleanup of unreferenced images—document your policy in README).

---

## Modules & Endpoints

### Auth & Users

#### `POST /api/register`
- **Description**: User registration. Password is hashed (bcrypt + salt).
- **Request body**:
```json
{
  "username": "francis",           // required, 3-20, letters/digits/_/-
  "password": "StrongP@ssw0rd",    // required, >=8, letters+digits (recommend special char)
  "realName": "Francis",           // optional, 0-50
  "dob": "2001-05-12",             // optional, YYYY-MM-DD
  "bio": "CS student"              // optional, 0-160
}
```
- **Response**:
  - **201 Created** + `Location: /api/users/:id`
  - Body: `{ "id": 123, "username": "francis", "createdAt": "..." }`
- **Errors**: `409 CONFLICT` (username taken), `422 VALIDATION_ERROR`

#### `POST /api/login`
- **Description**: Login and set session cookie (HTTP-only).
- **Request**: `{ "username": "francis", "password": "..." }`
- **Response**:
  - **200 OK** + `Set-Cookie: session=...; HttpOnly; SameSite=Lax`
  - Body: `{ "id": 123, "username": "francis", "isAdmin": false }`
- **Errors**: `401 AUTH_REQUIRED`

#### `POST /api/logout` (auth)
- **Description**: Invalidate session / expire cookie.
- **Response**: **204 No Content**

#### `GET /api/username-availability?username=xxx`
- **Description**: Real-time username availability check (pre-form submit).
- **Response**: `{ "available": true }` or `{ "available": false }`
- **Errors**: `422 VALIDATION_ERROR` (invalid username format)

#### `GET /api/me` (auth)
- **Description**: Current user profile.
- **Response**: `{ "id": 123, "username": "francis", "realName": "...", "avatarUrl": "...", "isAdmin": false }`

---

### Admin

#### `GET /api/users?page&pageSize&sort=username&order=asc` (admin)
- **Description**: List users (admin only).
- **Item shape**:
```json
{
  "id": 7,
  "username": "alice",
  "realName": "Alice",
  "avatarUrl": "/uploads/avatars/a.jpg",
  "isAdmin": false,
  "articlesCount": 12,
  "createdAt": "2025-10-20T12:00:00Z"
}
```
- **Auth**: admin required; otherwise **403 FORBIDDEN**.

#### `DELETE /api/users/:userId` (admin)
- **Description**: Delete user and **cascade** their articles/comments/likes/(optional)uploads.
- **Response**: **204 No Content**
- **Errors**: `404 NOT_FOUND`

---

### Articles

#### `GET /api/articles?q&authorId&sort=createdAt|title|likes&order=desc|asc&page&pageSize`
- **Description**: List articles with search (**title + content**, case-insensitive), author filter, pagination & sorting.
- **Suggested item fields**:
```json
{
  "id": 101,
  "title": "Intro to Markdown",
  "excerpt": "Markdown is a lightweight markup...",
  "author": { "id": 7, "username": "alice" },
  "createdAt": "2025-10-20T12:00:00Z",
  "updatedAt": "2025-10-21T09:00:00Z",
  "coverUrl": "/uploads/covers/101.jpg",
  "likesCount": 5,
  "commentsCount": 3,
  "likedByMe": false
}
```

#### `GET /api/articles/:articleId`
- **Description**: Article detail.
- **Response**: same fields as list, plus `contentHtml` (or `contentMarkdown` as primary).

#### `GET /api/me/articles?page&pageSize&sort&order` (auth)
- **Description**: List **my** articles (current author).

#### `POST /api/articles` (auth)
- **Description**: Create article (**201**).
- **Body (JSON or multipart/form-data)**:
```json
{ "title": "Hello", "contentHtml": "<p>world</p>", "coverUrl": "/uploads/..." }
```
- **Response**: **201 Created** + `Location: /api/articles/:id` (+ created resource or `{ "id": ... }`).

#### `PUT /api/articles/:articleId` (auth)
- **Description**: Replace article (author or admin).
- **Errors**: `403 FORBIDDEN` for non-author & non-admin.

#### `PATCH /api/articles/:articleId` (auth)
- **Description**: Partial update (optional).

#### `DELETE /api/articles/:articleId` (auth)
- **Description**: Delete article (author or admin). **Cascade** comments & likes; optionally clean unreferenced images.
- **Response**: **204 No Content**

---

### Likes

#### `POST /api/articles/:articleId/likes` (auth)
- **Description**: Like (idempotent — repeated likes still return liked=true).
- **Response**: `200 OK`
```json
{ "liked": true, "likesCount": 6 }
```

#### `DELETE /api/articles/:articleId/likes` (auth)
- **Description**: Unlike (idempotent).
- **Response**: `200 OK`
```json
{ "liked": false, "likesCount": 5 }
```

---

### Comments

#### `GET /api/articles/:articleId/comments`
- **Description**: Return a **flattened** list; the client builds a tree by `parentId`.
```json
[
  { "id": 1, "user": { "id": 7, "username": "alice", "avatarUrl": "/uploads/..." },
    "content": "Nice!", "parentId": null, "createdAt": "..." },
  { "id": 2, "user": { "id": 8, "username": "bob", "avatarUrl": "/uploads/..." },
    "content": "Agree", "parentId": 1, "createdAt": "..." }
]
```

#### `POST /api/articles/:articleId/comments` (auth)
- **Body**: `{ "content": "text", "parentId": null | 1 }`
- **Response**: **201 Created** + the new comment object.

#### `DELETE /api/comments/:commentId` (auth)
- **Description**: Deletable by **comment author** or **article author**.
- **Response**: **204 No Content** (otherwise `403 FORBIDDEN`).

---

### Uploads

#### `POST /api/uploads/avatars` (auth)
- **Form**: `multipart/form-data` with field name `file`.
- **Validation**: MIME whitelist (e.g., `image/png,image/jpeg`), size ≤ 2MB.
- **Response**: `{ "url": "/uploads/avatars/xxx.png" }`

#### `POST /api/uploads/article-images` (auth)
- **Description**: Upload images for article content (WYSIWYG friendly).
- **Response**: `{ "url": "/uploads/images/yyy.jpg" }`

> Static hosting: serve `/uploads/*` as read-only static files.

---

## Examples: cURL / fetch

**cURL login and store cookies:**
```bash
curl -i -c cookies.txt -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"francis","password":"StrongP@ssw0rd"}'
```

**cURL use cookies for protected endpoint:**
```bash
curl -b cookies.txt http://localhost:3000/api/me
```

**fetch with credentials:**
```js
fetch("/api/articles?page=1&pageSize=10", { credentials: "include" })
  .then(r => r.json())
  .then(console.log);
```

---

## Postman Collection Structure
- **Auth**: register / login / logout / me / username-availability
- **Admin**: users(list, delete)
- **Articles**: list / detail / mine / create / update / delete
- **Likes**: like / unlike
- **Comments**: list / create / delete
- **Uploads**: avatar / article-image
