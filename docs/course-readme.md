# Final project - A personal blogging system - Team WE SHALL PASS

## Team Information

### Team Name
TEAM WE SHALL PASS
![alt text](<../WE SHALL PASS.png>)

### Team Members
- Xinping Ji _(xji262@aucklanduni.ac.nz)_
- Francis Lee _(tli174@aucklanduni.ac.nz)_
- Aoran Li _(ali409@aucklanduni.ac.nz)_
- Danyang Li _(dli904@aucklanduni.ac.nz)_

## Special Setup Instructions

### Environment Variables Configuration
1. **Backend Configuration**
   - Configure the following environment variables in `backend/.env` file:
     - `PORT`: Backend server port, default 3000
     - `DB_FILENAME`: SQLite database file name
     - `DB_INIT_SCRIPT`: Path to the SQL script for initializing the database
     - `DB_FRONTEND_ORIGIN`: Frontend origin URL
     - `JWT_SECRET`: JWT signing key

2. **Frontend Configuration**
   - Configure the following environment variables in `frontend/.env` file:
     - `PUBLIC_TINYMCE_API_KEY`: TinyMCE API key
     - `PUBLIC_API_BASE_URL`: Backend API base URL
     - `PUBLIC_IMAGES_URL`: Images URL
     - `VITE_API_BASE_URL`: Backend API base URL

### Development Tools Configuration
- Recommended to use VSCode with the following extensions:
    - [VSCode Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
    - [VSCode Svelete](https://marketplace.visualstudio.com/items?itemName=svelte.svelte-vscode)
    - [Extension Pack for Java](https://marketplace.visualstudio.com/items?itemName=vscjava.vscode-java-pack)
    - [Debugger for Java](https://marketplace.visualstudio.com/items?itemName=vscjava.vscode-java-debug)
    - [Maven for Java](https://marketplace.visualstudio.com/items?itemName=vscjava.vscode-maven)

### Git Configuration
- Code formatting check:
  - Backend: `npm run format` to double check code is formatted
  - Frontend: `npm run format` to double check code is formatted

- All commits MUST have a brief descriptive message
- **Commit Message Format**: `<type>/<scope>-<short-desc>-<owner>`
  - **type**: feat, fix, refactor, docs, style, test, chore, ci/build
  - **scope**: users, articles, comments, etc.
  - **short-desc**: a short description of the change
  - **owner**: your name

## Sample Usernames & Passwords

1. **Regular User**
   - Username: `Francis`
   - Password: `Francis-123`

2. **Admin User**
   - Username: `Admin`
   - Password: `Admin-123`
   - Note: Has administrative privileges, can access Java Swing admin interface

## API Documentation

### Authentication API
- `POST /api/register` - Register a new user with profile picture upload support
- `POST /api/login` - Authenticate user and return JWT token
- `POST /api/logout` - Logout current user

### Users API
- `GET /api/users/check-username?username=xxx` - Check if username is available
- `GET /api/users/me` - Get current user information (requires authentication)
- `GET /api/users/:id` - Get user information by ID
- `GET /api/users/:id/interactions` - Get user interaction statistics
- `PUT /api/users/me` - Update current user profile (requires authentication)
- `POST /api/users/me/profile-pic` - Upload user avatar (requires authentication)
- `DELETE /api/users/me` - Delete current user account (requires authentication)

### Articles API
- `GET /api/articles` - Get articles with search, sorting, and pagination support
- `GET /api/articles/:id` - Get single article details
- `POST /api/articles` - Create new article (requires authentication)
- `PUT /api/articles/:id` - Update article (requires authentication, author only)
- `DELETE /api/articles/:id` - Delete article (requires authentication, author or admin)
- `POST /api/articles/:id/like` - Like/unlike article (requires authentication)
- `GET /api/articles/:id/like` - Get article like status (requires authentication)

### Comments API
- `GET /api/articles/:id/comments` - Get all comments for an article
- `POST /api/articles/:id/comments` - Create new comment/reply (requires authentication)
- `DELETE /api/comments/:id` - Delete comment (requires authentication, owner or article author)
- `POST /api/articles/comments/:commentId/like` - Like/unlike comment (requires authentication)
- `DELETE /api/articles/comments/:commentId/like` - Like/unlike comment (alternative endpoint)

### Admin API
- `GET /api/admin/users` - Get all users (requires admin authentication)
- `DELETE /api/admin/users/:id` - Delete user (requires admin authentication)

### Notifications API
- `GET /api/notifications` - Get current user notifications (requires authentication)
- `GET /api/notifications/unread-count` - Get unread notifications count (requires authentication)
- `PUT /api/notifications/:id/read` - Mark notification as read (requires authentication)
- `PUT /api/notifications/read-all` - Mark all notifications as read (requires authentication)
- `DELETE /api/notifications/:id` - Delete notification (requires authentication)

### Tags API
- `GET /api/tags` - Get all tags
- `GET /api/tags/articles` - Search articles by tags and keywords
- `GET /api/tags/:id/articles` - Get articles by tag ID
- `GET /api/articles/:id/tags` - Get tags for specific article
- `POST /api/articles/:id/tags` - Add tags to article (requires authentication)

### Favorites API
- `POST /api/favorites/articles/:id` - Favorite article (requires authentication)
- `DELETE /api/favorites/articles/:id` - Unfavorite article (requires authentication)
- `GET /api/favorites/articles/:id/status` - Check favorite status (requires authentication)
- `GET /api/favorites/my` - Get current user's favorites (requires authentication)
- `GET /api/articles/:id/favorites/count` - Get article favorite count

### File Upload API
- `POST /api/upload/image` - Image upload for TinyMCE editor (requires authentication)

## Description of All Pages in the Project's Webapp
1) Home Page
- Displays the welcome message “Welcome To PassLog.”
- Two primary actions at the bottom:
    - Login – opens a login modal; on success, navigates to Articles Page.
    - Sign Up – navigates to the Registration Page.

2) Registration Page
- Shows a registration form with the following fields:
    - Username, Password, Confirm Password, Real Name, Birthday, Bio, Avatar upload
- On successful submission, redirects to the Home Page.

3) Articles Page
- Music-themed landing page with a 3D rotating card carousel of posts.
- Each card shows cover image, title, author handle, short summary, and tags.
- Primary actions:
    - View All Articles – goes to the full list.
    - Refresh Articles – reloads the carousel with randomized posts.

4) All Articles Page
- Lists all published music posts and reviews.
- Search bar for keyword search.
    - Sort by Date, Title, Likes
    - Category filter bar with tags (e.g., News, Review, Album, Rock, R&B).
- Write New Article Button: Navigates to Write New Article Page.
- Each article card includes: Cover image, Title & author handle, Category tags, Short preview text

5) Article Detail Page
- Full view of a single post for reading and interaction.
- Sections:
    - Header & Author Info – title, author, published time, estimated read time, category tags.
    - Cover & Body – featured image and full content; Markdown/Rich Text supported.
    - Interaction Bar – like, bookmark, comment, edit (author only), delete (author only).
    - Comments – add comments (keyboard shortcut supported), like, reply and delete (author only); threaded replies.
    - Navigation – Back to Articles button.

6) My Articles Page (Login Required)
- For logged-in users to view and manage their published posts.
- Search bar for keyword search.
    - Sort by Date, Title, Likes
    - Category filter bar with tags (e.g., News, Review, Album, Rock, R&B).
- Write New Article Button: Navigates to Write New Article Page.
- Each card shows cover image & title, publication date, preview text, and interaction counts (likes, comments, bookmarks).

7) Write New Article Page (Login Required)
- Editor page for creating and publishing posts.
- Layout powered by TinyMCE rich-text editor.
- Edit Article: Article Title, Header Image (required), Article Content (text formatting, images, links), Tags (select 1–3),
- Drafts (save for later)
- Publish Article (saves to DB and publishes)

8) My Favorites Page (Login Required)
- Shows all posts the user has marked as favorites.
- Search bar for keyword search.
    - Sort by Date, Title, Likes, Favorite Time
    - Category filter bar with tags (e.g., News, Review, Album, Rock, R&B).
- Sort by Favorite Time
- Article card list with cover image, title, author handle, and preview

9) Profile Page (Login Required)
- Personal dashboard for viewing and managing profile and content.
- User Information: username, real name, birthday, editable bio, and avatar.
- Actions:
    - Edit Profile – update personal details
    - Back to Home
    - Logout
    - Notification – opens a small popup with recent likes/comments; includes VIEW ALL NOTIFICATIONS to open the Notification Page.
        - Each item includes interacting user, interaction type (liked/commented/replied), related article title, and timestamp.
        - Actions:
            - Mark All Read
            - View All Notifications – opens the full Notification Page
            - Real-time updates via the Express backend (secured with JWT).
- Tabbed Content:
    - My Articles – user’s posts with title, date, preview, and interaction counts.
    - Liked Articles – posts the user has liked.

10) Notification Page (Login Required)
- Full page to view and manage all notifications.
- Page Actions:
    - Refresh – fetch the latest notifications
    - Mark All Read – mark all unread items as read
- Notification List – shows interacting user, interaction type, related article, message content (if any), and timestamp.
    - Notification List Item Actions:
        - Mark Read – mark an item as read
        - Delete – remove an item

## Description of Java Swing Admin Interface
### Overview
The **Java Swing Admin Interface** provides a desktop-based administrative tool for managing users within the system. It interacts with the Node.js backend via HTTP requests and supports **login authentication**, **user viewing**, and **deletion operations**.

### Launching the Application
1. Open the project directory and navigate to: java-client/src/
2. Run the `Main.java` file to start the Java Swing Admin Interface.
3. Once launched, the interface will open a single main window (**JFrame**).

### Login and Authentication
The main window contains:
- Two input fields: **Username** and **Password**
- Three buttons: **Login**, **Logout**, and **Delete User**
#### Login Flow
- Initially, only the **Login** button is enabled.  
- Enter valid admin credentials:
    - Username: Admin
    - Password: Admin-123
- Click **Login** to send a POST request to the backend `/api/login` endpoint via the `API.java` class.
##### Upon Successful Login:
- The user’s JWT token is stored locally.
- The system verifies whether the logged-in user is an admin using the token’s payload (`isAdmin` field).
- If the user is **not** an admin:
- The system automatically logs them out.
- An error dialog is displayed.
- The **Login** button becomes disabled.
- The **Logout** button becomes enabled.
- The **Delete User** button is enabled only when a user row is selected in the table.

### Main Interface and Features
Once logged in as an admin, the interface provides the following functionalities:
#### 1. User Table (`JTable`)
- Displays all registered users retrieved from the backend.
- Automatically updates after login, logout, or when a user is deleted.
- Only available while authenticated as an admin.

##### 2. User Profile Display (`AvatarPanel`)
- When selecting a row in the user table, the right-hand panel displays:
    - The selected user’s username
    - Their profile image (avatar), retrieved from the server via an HTTP request
- The image is displayed as a centered thumbnail.  
- Data loading is performed asynchronously to prevent UI freezing.

#### 3. Delete User
- The **Delete User** button is enabled only when a user is selected and the admin is authenticated.  
- When clicked, the system sends a DELETE request to: /api/admin/users/:id
- Upon success:
    - The user is removed from the database.
    - The user is removed from the table view.

#### 4. Logout
- Click **Logout** button to:
    - Clear the JWT token.
    - Clear all data from the user table.
    - Disable both **Logout** and **Delete User** buttons.

#### Backend Integration
- The Swing interface communicates with the backend using HTTP requests through the `API.java` class located in: java-client/src/pccit/finalproject/javaclient/controller/
- It connects to the backend endpoint: http://localhost:3000/api
- The backend routes are implemented in the backend/src/routes/api folder, and database operations are defined in the backend/src/data folder.

#### Design and Implementation Details
- The interface follows the MVC (Model–View–Controller) pattern:
    - User.java – defines the User model.
    - UserTableModel.java – implements a custom table adapter for displaying users.
    - AdminApp.java – handles UI logic and interactions.
    - API.java – acts as the controller for backend communication.
- The application converts between JSON and Java objects using utility methods in JSONUtils.java.
- External libraries used are stored in java-client/lib/.
