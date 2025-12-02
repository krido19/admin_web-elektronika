# Aksara Jawa Project (VIP Access App)

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-1199EE?style=for-the-badge&logo=capacitor&logoColor=white)

A comprehensive platform for learning and preserving Aksara Jawa, featuring OCR scanning, translation tools, and a robust admin dashboard. Built with modern web technologies and packaged for Android.

## 📖 About

This project aims to bridge the gap between traditional Javanese script and modern technology. It provides users with tools to scan, translate, and learn Aksara Jawa, while offering a managed access system for premium features.

## 🛠️ Tech Stack

*   **Frontend:** React 18, Vite, Tailwind CSS, Lucide React
*   **Backend:** Supabase (Auth, Database, Realtime, Storage)
*   **Mobile:** Capacitor (Android)
*   **State Management:** React Context / Hooks
*   **Routing:** React Router DOM

## ✨ Features

*   **🔐 Role-Based Access Control (RBAC):**
    *   **User:** Standard access to learning tools.
    *   **Admin:** Manage access codes, view statistics, update app settings.
    *   **Superadmin:** Full system control.
*   **📷 OCR & Translation:** Scan Aksara Jawa from images and translate them.
*   **🎟️ Access Code System:** Secure signup flow requiring valid generated codes.
*   **⚙️ Dynamic Settings:** Remote configuration of app pricing and other variables.
*   **🌗 Dark/Light Mode:** Fully responsive UI with theme support.

## 🗄️ Database Schema

The application uses Supabase (PostgreSQL) with the following core tables:

### `profiles`
Stores user profile information and roles.
*   `id` (UUID, PK): References `auth.users`.
*   `email` (Text): User email.
*   `role` (Text): 'user', 'admin', or 'superadmin'.
*   `plain_password` (Text): *Note: Stored for specific admin requirements (Insecure).*

### `access_codes`
Manages VIP access codes for user registration.
*   `code` (Text, PK): The unique access code.
*   `created_by` (UUID): Admin who generated the code.
*   `is_used` (Boolean): Status of the code.
*   `used_by` (UUID): User who claimed the code.

### `app_settings`
Global application configuration.
*   `key` (Text, PK): Setting name (e.g., 'vip_price').
*   `value` (Text): Setting value.

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
*   **Node.js** (v18+)
*   **Java JDK 21** (Required for Android Build)
    *   *Verify with:* `java -version`
*   **Android Studio** (Latest version with Android SDK)

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/krido19/aksara_jawa_private.git
    cd project-aksara-jawa
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Supabase Setup

Run the provided SQL migration files in your Supabase SQL Editor:
1.  `supabase_setup.sql`: Creates tables and policies.
2.  `migration_access_code.sql`: Functions for code generation.
3.  `migration_settings.sql`: Settings table setup.

## 💻 Development

Start the local development server:

```bash
npm run dev
```
Access the app at `http://localhost:5173`.

## 📱 Android Build Guide

### 1. Build Web Assets
Compile the React application for production:
```bash
npm run build
```

### 2. Sync with Android
Copy the web assets to the native Android project:
```bash
npx cap sync android
```

### 3. Build APK
Navigate to the android directory and build:

**Option A: Command Line**
```bash
cd android
./gradlew assembleDebug
```
*Output:* `android/app/build/outputs/apk/debug/app-debug.apk`

**Option B: Android Studio**
```bash
npx cap open android
```
Then click the "Run" or "Build" button in Android Studio.

## 🔧 Troubleshooting (Android Build)

We have documented specific solutions for common build environment issues.

### 🔴 Issue 1: "Gradle requires Java 8/11/17..." but you have Java 21
**Cause:** Gradle might pick up an old Java version from the system path.
**Solution:**
1.  Open `android/gradle.properties`.
2.  Add the following line to explicitly point to your Java 21 installation:
    ```properties
    org.gradle.java.home=C:\\Program Files\\Microsoft\\jdk-21.0.9.10-hotspot
    ```
    *(Note: Adjust the path if your JDK is installed elsewhere. Use double backslashes `\\` on Windows.)*

### 🔴 Issue 2: "SDK Location not found"
**Cause:** The build tool doesn't know where your Android SDK is installed.
**Solution:**
1.  Create a file named `local.properties` in the `android/` folder.
2.  Add your SDK path:
    ```properties
    sdk.dir=C\:\\Users\\Electronica industri\\AppData\\Local\\Android\\Sdk
    ```
    *(Note: Replace `Electronica industri` with your actual username if different. Ensure NO trailing spaces at the end of the line.)*

## 📂 Project Structure

```
├── android/              # Native Android project files
├── public/               # Static assets (redirect.html, icons)
├── src/
│   ├── components/       # Reusable UI components
│   ├── contexts/         # React Context (Auth, Theme)
│   ├── pages/            # Application views/routes
│   ├── lib/              # Supabase client & utilities
│   ├── App.jsx           # Main application entry
│   └── main.jsx          # DOM rendering
├── supabase_setup.sql    # Database schema definitions
├── capacitor.config.json # Capacitor configuration
└── package.json          # Dependencies and scripts
```

## 🤝 Contributing

1.  Fork the repository.
2.  Create a feature branch (`git checkout -b feature/AmazingFeature`).
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4.  Push to the branch (`git push origin feature/AmazingFeature`).
5.  Open a Pull Request.

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
