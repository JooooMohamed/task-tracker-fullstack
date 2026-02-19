# 📋 Task Tracker - Full Stack Application

A modern, full-stack task management application built with the MERN stack (MongoDB, Express, React/Next.js, Node.js) and TypeScript. Features include user authentication, task CRUD operations, priority levels, due dates, tags, dark mode, keyboard shortcuts, and real-time notifications.

## ✨ Features

### 🔐 Authentication

- User registration and login with JWT
- Secure password hashing with bcrypt
- Protected routes and API endpoints
- Persistent authentication with Zustand

### 📝 Task Management

- Create, read, update, and delete tasks
- Task descriptions and titles
- Priority levels (Low, Medium, High) with color coding
- Due dates with visual indicators
- Task status (Pending, In Progress, Completed) with inline dropdown
- Tags/categories for better organization
- Inline status updates

### 🎨 User Interface

- Clean, modern UI with Tailwind CSS
- **Dark mode** with toggle button and localStorage persistence
- Responsive design optimized for mobile and desktop
- Real-time toast notifications
- Loading states and error handling
- Empty states with helpful messages
- Statistics dashboard (total, pending, in-progress, completed)

### 🔍 Advanced Features

- Search tasks by title
- Filter by status
- Sort by priority, due date, or creation date
- Export tasks as JSON or CSV
- **Keyboard shortcuts**:
  - `N` - Focus on new task input
  - `/` - Focus on search
  - `D` - Toggle dark mode
  - `Esc` - Cancel/blur input
- User-specific tasks (isolation)
- Beautiful icons with Lucide React

## 🛠️ Tech Stack

### Frontend

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Zustand** - State management with localStorage
- **Tailwind CSS** - Styling with dark mode support
- **Axios** - HTTP client
- **React Hot Toast** - Notifications
- **Lucide React** - Icons

### Backend

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **TypeScript** - Type safety
- **JWT** - Authentication
- **bcrypt** - Password hashing

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- MongoDB Atlas account or local MongoDB

### Installation

1. **Clone the repository**

   ```bash
   git clone <your-repo-url>
   cd task-tracker-fullstack
   ```

2. **Backend Setup**

   ```bash
   cd backend
   npm install
   ```

   Create a `.env` file in the backend directory:

   ```env
   MONGO_URI=mongodb+srv://your_username:your_password@cluster.mongodb.net/task-tracker
   JWT_SECRET=your_super_secret_jwt_key_change_this
   PORT=5001
   NODE_ENV=development
   ```

3. **Frontend Setup**

   ```bash
   cd frontend
   npm install
   ```

   Create a `.env.local` file in the frontend directory:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5001
   ```

### Running the Application

1. **Start the Backend Server**

   ```bash
   cd backend
   npm run dev
   ```

   Server runs on `http://localhost:5001`

2. **Start the Frontend**

   ```bash
   cd frontend
   npm run dev
   ```

   Application runs on `http://localhost:3000`

3. **Access the Application**
   - Open your browser and navigate to `http://localhost:3000`
   - Register a new account
   - Start managing your tasks!

## 📁 Project Structure

```
task-tracker-fullstack/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   └── task.controller.ts
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts
│   │   ├── models/
│   │   │   ├── task.model.ts
│   │   │   └── user.model.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   └── tasks.routes.ts
│   │   ├── utils/
│   │   │   └── generateToken.ts
│   │   └── server.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TaskForm.tsx
│   │   │   └── TaskList.tsx
│   │   ├── pages/
│   │   │   ├── _app.tsx
│   │   │   ├── index.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── store/
│   │   │   └── authStore.ts
│   │   ├── styles/
│   │   │   └── globals.css
│   │   ├── types/
│   │   │   └── task.d.ts
│   │   └── utils/
│   │       └── api.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── .env.local.example
└── README.md
```

## 🔑 API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Tasks (Protected)

- `GET /api/tasks` - Get all user tasks
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

## 🎯 Usage

### Creating a Task

1. Enter task title (required)
2. Add description (optional)
3. Select priority level
4. Set due date (optional)
5. Click "Add Task"

### Managing Tasks

- **Edit**: Click the "Edit" button on any task
- **Delete**: Click the "Delete" button to remove
- **Filter**: Use the status dropdown to filter tasks
- **Search**: Type in the search box to find tasks
- **Sort**: Use sort dropdown to organize tasks

## 🔒 Security Features

- JWT-based authentication
- Bcrypt password hashing
- Protected API routes
- User-specific data isolation
- HTTP-only secure cookies (recommended for production)

## 🚀 Future Enhancements

- [ ] Task categories/tags
- [ ] Task sharing and collaboration
- [ ] Recurring tasks
- [ ] Task attachments
- [ ] Email notifications
- [ ] Dark mode
- [ ] Mobile app
- [ ] Export tasks (CSV/PDF)

## 📝 License

This project is open source and available under the MIT License.

## 👨‍💻 Author

Your Name

## 🙏 Acknowledgments

- Built with modern web technologies
- Inspired by popular task management apps
- Community feedback and contributions

---

**Happy Task Managing! 🎉**
