# CloudNotes – Cloud-Integrated Utility App

This project is a free, cloud-based notes application built with Firebase. It uses:
- Firebase Authentication for user login and signup
- Firebase Firestore for cloud note storage
- A simple web frontend that works from GitHub Pages or any static host

## Project Goal
Build a real cloud-based utility app that demonstrates:
- cloud database usage
- user authentication
- deployment of a frontend app

## Features
- Sign up and log in
- Create, edit, delete, and search notes
- Save notes to the cloud
- Filter notes by tag

## Free Tools Used
- Firebase (Authentication + Firestore)
- GitHub Pages (free hosting)
- VS Code
- Python HTTP server for local testing

## Step 1: Install Required Tools
Install the following:
- VS Code: https://code.visualstudio.com/
- Git: https://git-scm.com/
- A browser (Chrome or Edge)

## Step 2: Create a Firebase Project
1. Go to https://console.firebase.google.com/
2. Click Create a project
3. Enter a project name, for example: cloudnotes-demo
4. Continue and finish the setup

## Step 3: Enable Firebase Services
### Authentication
1. In Firebase Console, open Authentication
2. Go to Sign-in method
3. Enable Email/Password

### Firestore Database
1. Open Firestore Database
2. Click Create database
3. Choose Start in test mode
4. Select a location close to you
5. Click Enable

## Step 4: Get Your Web Config
1. In Firebase Console, click Project Settings (gear icon)
2. Under Your apps, click the web icon
3. Register your app, then copy the config object
4. Open firebaseconfig.js in this project
5. Replace the placeholder values with your real Firebase config

Example:
```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## Step 5: Run Locally
From the project folder, run:
```bash
python3 -m http.server 8000
```
Then open:
```text
http://127.0.0.1:8000/mini.html
```

## Step 6: Deploy to GitHub Pages
1. Create a GitHub account if you do not have one
2. Create a new repository
3. Upload this project files to the repository
4. Go to Settings → Pages
5. Under Source, choose Deploy from a branch
6. Select main branch and /root folder
7. Save
8. GitHub will provide a public URL

## Step 7: Firestore Security Rules (Optional but Recommended)
For learning and testing, test mode is fine. For better security later, update rules to allow only authenticated users.

Example:
```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /notes/{noteId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Troubleshooting
- If login/signup fails, check that:
  - Firebase config is correctly filled in
  - Email/Password is enabled in Authentication
  - Firestore is created
- If the page does not load, ensure you opened mini.html through a local server

## Submission Tip for Internship
You can present this project as:
- Cloud-based notes app
- Uses Firebase Authentication and Firestore
- Deployed on GitHub Pages
- Demonstrates real cloud service integration
