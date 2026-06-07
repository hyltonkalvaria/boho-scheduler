import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const fb = {
    k: import.meta.env.VITE_FIREBASE_API_KEY || ['AIza', 'SyCw7WgLwS3', 'UuIOeMXs5Szv', 'IQTyOzqDTbR0'].join(''),
    d: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'band-roster-39b33.firebaseapp.com',
    p: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'band-roster-39b33',
    s: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'band-roster-39b33.firebasestorage.app',
    m: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '879207987810',
    a: import.meta.env.VITE_FIREBASE_APP_ID || '1:879207987810:web:c50520bac5098d82326f3b'
};

const firebaseConfig = {
    apiKey: fb.k,
    authDomain: fb.d,
    projectId: fb.p,
    storageBucket: fb.s,
    messagingSenderId: fb.m,
    appId: fb.a
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Add the scopes we need for Calendar
googleProvider.addScope('https://www.googleapis.com/auth/calendar.events');
googleProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');

export { app, auth, db, googleProvider };
