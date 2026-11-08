# 📚 BookNook Server API

> Backend REST API for **BookNook – A Small Online Library**. Built with Express.js, MongoDB Native Driver, and JWT Authentication.
> 
> *Live Server API URL*: [https://cat-ron-server.onrender.com](https://cat-ron-server.onrender.com)  
> *Live Client URL*: [https://cat-ron.vercel.app](https://cat-ron.vercel.app)  
> *Theme*: "Add a book, borrow a book, return a book."

---

## 🌟 Key Features

- **Robust REST API Architecture**: Modular routing for books catalogue, borrowing workflows, and JWT authentication.
- **Atomic Inventory Management**: Dynamically tracks book copies on borrow (`$inc: { copies: -1 }`) and return (`$inc: { copies: 1 }`).
- **Concurrent Borrow Prevention**: Strict validation preventing users from borrowing the same title concurrently until returned.
- **Secure JWT Authorization**: Protected routes enforce JSON Web Token verification with ownership validations on update and delete.
- **Advanced Querying & Filtering**: Full support for sorting (newest first, alphabetical), category filtering, and regex keyword search.
- **Resilient MongoDB Connection**: Connection pooling, automatic reconnection, and cross-platform DNS resolution.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js (v20+)
- **Framework**: Express.js (v4)
- **Database**: MongoDB Atlas (MongoDB Native Driver v6)
- **Security & Tokens**: JSON Web Token (`jsonwebtoken`), CORS, Cookie Parser
- **Development**: Nodemon, Dotenv

---

## 📡 API Endpoints

### 1. Books Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/books` | Public | Get all books (Supports `?sort=newest`, `?limit=6`, `?category=Fiction`, `?search=term`) |
| `GET` | `/books/:id` | Public / Protected | Get a single book by its MongoDB ObjectId |
| `POST` | `/books` | Protected (JWT) | Add a new book to the library catalogue |
| `PATCH` | `/books/:id` | Protected (JWT) | Update book information (Restricted to owner) |
| `DELETE` | `/books/:id` | Protected (JWT) | Remove a book from the library (Restricted to owner) |

### 2. Borrows Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/borrows` | Protected (JWT) | Borrow a book (Decrements copy by 1; rejects if 0 copies or double-borrowed) |
| `GET` | `/borrows` | Protected (JWT) | Retrieve all active borrows of the authenticated user |
| `DELETE` | `/borrows/:id` | Protected (JWT) | Return a borrowed book (Increments copy by 1; removes borrow record) |

### 3. Authentication & Health Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Server health status and available endpoints summary |
| `POST` | `/jwt` | Public | Issue signed JWT token based on authenticated session |
| `GET` | `/auth/me` | Protected (JWT) | Validate active token and inspect decoded user payload |

---

## ⚙️ Environment Variables

Create a `.env` file in the root of the server folder:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?appName=BookNook
DB_NAME=booknook_db
JWT_SECRET=your_jwt_super_secret_key
CLIENT_URL=http://localhost:3000
```

---

## 🚀 Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/EHMahi9/Cat_Ron_Server.git
   cd Cat_Ron_Server
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Seed the database (Optional)**:
   ```bash
   npm run seed
   ```

4. **Start development server**:
   ```bash
   npm run dev
   ```

5. **Start production server**:
   ```bash
   npm start
   ```

---

## 📄 License

This project is licensed under the MIT License.
