import { auth } from './firebase';
import { onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from 'firebase/auth';
import { googleProvider } from './firebase';

const BROWSER = typeof window !== 'undefined';
const TOKEN_KEY = 'boclub_calendar_google_token';

export const authStore = $state({
    user: null,
    accessToken: BROWSER ? localStorage.getItem(TOKEN_KEY) : null,
    isAuthenticated: false,
    loading: true,
    error: null
});

if (BROWSER) {
    onAuthStateChanged(auth, (user) => {
        authStore.user = user;
        // Verify we also have a fresh token for calendar
        authStore.isAuthenticated = !!user && !!authStore.accessToken;
        authStore.loading = false;
    });
}

export async function login() {
    authStore.loading = true;
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const token = credential.accessToken;
        
        authStore.accessToken = token;
        localStorage.setItem(TOKEN_KEY, token);
        
        // This ensures the isAuthenticated reactive state flips immediately
        authStore.user = result.user;
        authStore.isAuthenticated = true;
    } catch (e) {
        authStore.error = e.message;
    } finally {
        authStore.loading = false;
    }
}

export async function logout() {
    await signOut(auth);
    authStore.accessToken = null;
    authStore.isAuthenticated = false;
    if (BROWSER) {
        localStorage.removeItem(TOKEN_KEY);
    }
}
