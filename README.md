# AMS – Adaptive Management Suite

## 📖 Overview
AMS (Adaptive Management Suite) is a comprehensive, flexible, and scalable full-stack web application designed for organizational management. It seamlessly integrates multiple management modules into a unified platform, offering tailored solutions for diverse administrative needs. 

## ✨ Key Modules & Features
- **Academic/Educational Management**: Robust bidirectional linking for Faculty, Batches, Courses, and student tracking.
- **Event Management System (EMS)**: Complete event lifecycle management including team collaboration, participants, ticketing, and interactive event layouts.
- **Hotel Management System (HMS)**: Comprehensive room handling, guest reservations, and an advanced, dynamic billing panel with extra services tracking.
- **Role-Based Access Control (RBAC)**: Secure, granular access tailored for Admins, Managers, Faculty, Owners, and Team Members.
- **Interactive Canvas Tools**: Features an interactive canvas with precision drawing and erasing functionalities.

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19 (via Vite)
- **Routing**: React Router DOM (v7)
- **API Client**: Axios
- **Notifications**: React Hot Toast

### Backend
- **Environment**: Node.js & Express.js
- **Database**: MongoDB (Mongoose ORM)
- **Authentication**: JSON Web Tokens (JWT) & bcryptjs
- **File Uploads**: Multer
- **Middleware**: cors, cookie-parser, dotenv, express-validator

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) (Local instance or Atlas URI)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd newAMS
   ```

2. **Backend Setup:**
   ```bash
   cd backend
   npm install
   
   # Provide your environment variables here (e.g., set up a .env file with PORT, MONGO_URI, JWT_SECRET, etc.)
   
   npm run dev # Starts the backend development server using nodemon
   ```

3. **Frontend Setup:**
   ```bash
   cd ../frontend
   npm install
   npm run dev # Starts the Vite development server
   ```

4. Open your browser and navigate to `http://localhost:5173` (or the port specified by Vite) to view the application.

4. Open your browser and navigate to `http://localhost:5173` (or the port specified by Vite) to view the application.

## ☁️ Deploying to Render.com

This project is configured to be deployed easily on [Render](https://render.com). We recommend deploying the backend as a **Web Service** and the frontend as a **Static Site**.

### 1. Deploying the Backend (Web Service)
1. In your Render Dashboard, click **New +** and select **Web Service**.
2. Connect your GitHub repository.
3. Configure the service:
   - **Name**: `ams-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
4. Add the following **Environment Variables**:
   - `MONGO_URI`: Your MongoDB Atlas connection string.
   - `JWT_SECRET`: A secure random string for signing tokens.
   - `CLIENT_URL`: The URL where your frontend will be hosted (e.g., `https://ams-frontend.onrender.com`). You can add this *after* you deploy the frontend.
5. Click **Create Web Service**. Wait for the deployment to finish and copy the backend URL (e.g., `https://ams-backend.onrender.com`).

### 2. Deploying the Frontend (Static Site)
1. In your Render Dashboard, click **New +** and select **Static Site**.
2. Connect your GitHub repository.
3. Configure the site:
   - **Name**: `ams-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
4. Add the following **Environment Variables**:
   - `VITE_API_URL`: The URL of your deployed backend + `/api` (e.g., `https://ams-backend.onrender.com/api`).
5. Advanced Settings -> **Redirects/Rewrites**:
   - Add a rule to support React Router:
   - **Source**: `/*`
   - **Destination**: `/index.html`
   - **Action**: `Rewrite`
6. Click **Create Static Site**.

Once both are live, ensure the `CLIENT_URL` in your backend matches the frontend's URL, and the `VITE_API_URL` in your frontend matches the backend's URL.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page.

## 👤 Author
**NabajyotiK06**

## 📜 License
This project is licensed under the ISC License.
