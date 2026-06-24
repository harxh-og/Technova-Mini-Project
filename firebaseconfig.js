// ═══════════════════════════════════════════════════════════
//  firebase-config.js
//
//  ⚠️  IMPORTANT: Replace the values below with YOUR Firebase
//  project's config. See README.md for step-by-step instructions.
//
//  To get your config:
//  1. Go to https://console.firebase.google.com
//  2. Open your project → Project Settings (⚙️ gear icon)
//  3. Scroll to "Your apps" → choose your Web App
//  4. Copy the firebaseConfig object and paste it below
// ═══════════════════════════════════════════════════════════

import { initializeApp }       from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth }             from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore }        from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// 🔴 REPLACE THIS ENTIRE OBJECT with your own Firebase config
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

// Initialize Firebase services
const app  = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);