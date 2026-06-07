# Boclub Calendar Manager

A modern, fast web interface to manage your band's Google Calendar schedule.

## Features
- **Tabular View:** View your entire season's schedule in a clean, spreadsheet-like table.
- **Sync to Google:** Any changes (add, edit, delete) are instantly synced to your shared Google Calendar.
- **Modern Stack:** Built with SvelteKit and Tailwind CSS for a highly responsive experience.

## Setup Instructions

To make this app functional, you need to configure a Google Cloud Project to allow it to communicate with the Google Calendar API.

### 1. Create a Google Cloud Project
1.  Go to the [Google Cloud Console](https://console.cloud.google.com/).
2.  Create a new project (e.g., "Boclub Calendar").

### 2. Enable the Google Calendar API
1.  In the sidebar, go to **APIs & Services > Library**.
2.  Search for **"Google Calendar API"** and click **Enable**.

### 3. Configure OAuth Consent Screen
1.  Go to **APIs & Services > OAuth consent screen**.
2.  Choose **External** (unless you are using a Google Workspace organization).
3.  Fill in the required app information (App name, support email, etc.).
4.  In the **Scopes** section, add:
    - `https://www.googleapis.com/auth/calendar.events`
    - `https://www.googleapis.com/auth/calendar.readonly`
5.  Add your own email as a **Test User** (since the app is not "verified" by Google yet).

### 4. Create OAuth Credentials
1.  Go to **APIs & Services > Credentials**.
2.  Click **Create Credentials > OAuth client ID**.
3.  Select **Web application** as the Application type.
4.  Add **Authorized JavaScript origins**:
    - `http://localhost:5173` (for local development)
5.  Click **Create** and copy your **Client ID**.

### 5. Configure the App
1.  Open the `.env` file in this directory.
2.  Replace `your-client-id-here.apps.googleusercontent.com` with the Client ID you just copied.

## Development
Run the following command to start the development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
