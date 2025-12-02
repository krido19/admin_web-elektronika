# VIP Access App

This is an Android application built with React, Supabase, and Capacitor.

## Setup Instructions

### 1. Supabase Setup
1.  Create a new project at [Supabase](https://supabase.com).
2.  Go to the **SQL Editor** in your Supabase dashboard.
3.  Open the file `supabase_setup.sql` from this project.
4.  Copy the content and paste it into the SQL Editor, then run it.
5.  Go to **Project Settings > API**.
6.  Copy the `Project URL` and `anon` public key.

### 2. Configure App
1.  Open `src/supabaseClient.js`.
2.  Replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with your actual values.

### 3. Run Locally
```bash
npm install
npm run dev
```

### 4. Build for Android
1.  Build the web assets:
    ```bash
    npm run build
    ```
2.  Sync with Capacitor:
    ```bash
    npx cap sync
    ```
3.  Open in Android Studio:
    ```bash
    npx cap open android
    ```
4.  Run the app on an emulator or device from Android Studio.

## Features
- **Role-based Login**: User, Admin, Superadmin.
- **Access Code System**: Users need a code to sign up.
- **Admin Dashboard**: Generate codes, set VIP price.
- **Superadmin Dashboard**: View user passwords (insecure feature as requested).
- **Dark/Light Mode**: Toggle available on all screens.
