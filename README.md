# PassLog

PassLog is a music-themed personal blogging system built by Team WE SHALL PASS for the University of Auckland COMPSCI 718 and 719 final project. Readers can discover articles and registered users can write posts, manage profiles, interact through comments and likes, and save favourites. A separate Java Swing client provides administrative user management.

## Features

- Register, sign in, edit a profile and upload an avatar.
- Create, edit, browse and search articles with tags and a rich-text editor.
- Like and bookmark posts, reply to comments and view notifications.
- Use the Java desktop client to sign in as an administrator and manage users.

## Screenshots

The original course report includes this view of the notification page.

![Notification page](docs/media/notification-page.png)

## Technology and structure

| Component | Technology | Directory |
| --- | --- | --- |
| Web interface | SvelteKit, Svelte and TinyMCE | `frontend/` |
| API | Node.js and Express | `backend/` |
| Data storage | SQLite | `backend/src/data/` |
| Desktop administrator | Java Swing | `java-client/` |

The browser and desktop client communicate with the Express API. The backend uses SQLite and initialises a new database from `backend/src/sql/init-db.sql`.

## Getting started

This is an archived course project. You need Node.js and npm for the web application, and a JDK if you want to run the desktop client.

1. Configure `backend/.env`. The backend uses `PORT`, `DB_FILENAME`, `DB_INIT_SCRIPT`, `FRONTEND_ORIGIN` and `JWT_SECRET`. For a local installation, point `DB_INIT_SCRIPT` to `src/sql/init-db.sql` and set a fresh JWT secret.
2. In `backend/`, run `npm install` and `npm start`. The default port is 3000. A new database is created when the configured database file does not exist.
3. Configure `frontend/.env` with `PUBLIC_API_BASE_URL=http://localhost:3000/api`, `PUBLIC_IMAGES_URL=http://localhost:3000/uploads` and `VITE_API_BASE_URL=http://localhost:3000/api`.
4. In `frontend/`, run `npm install` and `npm run dev`. Open the address printed by Vite.
5. To use the Java Swing client, open `java-client/` in a Java IDE and run `Main.java` from `java-client/src/`. The client expects the API on localhost port 3000.

The preserved implementation includes an original TinyMCE client key in its source and course configuration. Use your own configuration before deploying and avoid treating the historical key as a private credential.

The [original course README](docs/course-readme.md) contains the team's detailed API and interface notes.

## Contribution

Francis Lee contributed to backend authentication and integration, article and profile interfaces, the favourites experience, and subsequent fixes. The original pull requests for the profile and favourites work and a follow-up fix are preserved as [PR 46](docs/collaboration/school/pull-requests/46.md) and [PR 47](docs/collaboration/school/pull-requests/47.md). Git history retains individual authorship across the whole team.

## Team and project origin

Created by Xinping Ji, Francis Lee, Aoran Li and Danyang Li as Team WE SHALL PASS. The repository preserves the development history from [the original course repository](https://github.com/UOA-PGCIT-S2-2025/pgcit-final-project-we-shall-pass). Access to that source requires permission.

The [collaboration archive](docs/collaboration/README.md) contains snapshots of the available original issues, pull requests and reviews. It does not recreate them as native GitHub issues.
