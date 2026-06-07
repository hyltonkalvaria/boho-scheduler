import { db } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc, writeBatch } from 'firebase/firestore';
import { authStore } from './authStore.svelte.js';

const BROWSER = typeof window !== 'undefined';

const INITIAL_RULES = [
    { summary: 'Billy Barton', offset: -2, start: '15:30', end: '16:30', loc: 'Museum' },
    { summary: 'Tunerville Dinner', offset: -2, start: '18:00', end: '20:00', loc: 'Band Camp' },
    { summary: 'Care\'s Wake Rehearsal', offset: -1, start: '10:00', end: '11:00', loc: 'TBD' },
    { summary: 'New Member Reception', offset: -1, start: '16:00', end: '17:00', loc: 'Pig & Whistle' },
    { summary: 'New Member Party', offset: -1, start: '17:00', end: '18:00', loc: 'Bella Union' },
    { summary: 'Rehearsal', offset: 0, start: '09:00', end: '11:00', loc: 'Band Camp' },
    { summary: 'German Band', offset: 0, start: '13:00', end: '14:00', loc: 'Owlers' },
    { summary: 'Care\'s Wake Rehearsal', offset: 0, start: '16:00', end: '17:00', loc: 'Campfire Circle' },
    { summary: 'German Band', offset: 0, start: '17:15', end: '18:00', loc: 'Owl\'s Nest' },
    { summary: 'Care\'s Wake', offset: 0, start: '21:30', end: '22:30', loc: 'Campfire Circle' },
    { summary: 'Bastille Day', offset: 1, start: '08:00', end: '09:00', loc: 'Forepeaks' },
    { summary: 'German Band', offset: 5, start: '16:30', end: '17:30', loc: 'Sunshiners' },
    { summary: 'Tech Rehearsal', offset: 7, start: '09:30', end: '10:30', loc: 'Lakeside' },
    { summary: 'Performance', offset: 7, start: '12:00', end: '13:00', loc: 'Lakeside' },
    { summary: 'Band Lunch', offset: 7, start: '13:30', end: '15:00', loc: 'Band Camp' },
    { summary: 'Stands Warmup', offset: 7, start: '20:30', end: '21:15', loc: 'Field Circle' },
    { summary: 'German Band', offset: 12, start: '16:30', end: '17:30', loc: 'Piedmont' },
    { summary: 'German Band', offset: 13, start: '13:00', end: '14:00', loc: 'Star and Garter' },
    { summary: 'Old Guard', offset: 13, start: '18:30', end: '19:00', loc: 'Moro' },
    { summary: 'Tamales', offset: 14, start: '12:00', end: '13:00', loc: 'River Lair' },
    { summary: 'Water Carnival', offset: 14, start: '14:00', end: '16:00', loc: 'River' },
    { summary: 'Stands Warmup', offset: 14, start: '20:30', end: '21:15', loc: 'Field Circle' }
];

export const draftStore = $state({
    items: [],
    rules: INITIAL_RULES,
    anchorEncampment: '2026-07-11',
    anchorSpringJinks: '2026-05-15',
    loading: true
});

export async function loadUserData() {
    if (!authStore.user) return;
    draftStore.loading = true;
    
    try {
        const userId = authStore.user.uid;
        
        // Load Settings (Anchors & Rules)
        const settingsRef = doc(db, 'user_settings', userId);
        const settingsSnap = await getDoc(settingsRef);
        
        if (settingsSnap.exists()) {
            const data = settingsSnap.data();
            draftStore.rules = data.rules || INITIAL_RULES;
            draftStore.anchorEncampment = data.anchorEncampment || '2026-07-11';
            draftStore.anchorSpringJinks = data.anchorSpringJinks || '2026-05-15';
        }

        // Load Drafts
        const draftsRef = collection(db, 'users', userId, 'drafts');
        const draftsSnap = await getDocs(draftsRef);
        draftStore.items = draftsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
    } catch (e) {
        console.error('Error loading user data:', e);
    } finally {
        draftStore.loading = false;
    }
}

export async function saveSettings() {
    if (!authStore.user) return;
    const userId = authStore.user.uid;
    await setDoc(doc(db, 'user_settings', userId), {
        rules: draftStore.rules,
        anchorEncampment: draftStore.anchorEncampment,
        anchorSpringJinks: draftStore.anchorSpringJinks
    });
}

export async function updateDrafts(newItems) {
    if (!authStore.user) return;
    const userId = authStore.user.uid;
    const draftsRef = collection(db, 'users', userId, 'drafts');
    
    // For simplicity, we wipe and re-save drafts (Batch)
    // In a high-traffic app, we'd do incremental updates
    const batch = writeBatch(db);
    
    // Delete existing
    const existing = await getDocs(draftsRef);
    existing.forEach(d => batch.delete(d.ref));
    
    // Add new
    newItems.forEach(item => {
        const newDoc = doc(draftsRef);
        batch.set(newDoc, { ...item, id: newDoc.id });
    });
    
    await batch.commit();
    draftStore.items = newItems;
}

export async function clearDrafts() {
    await updateDrafts([]);
}
