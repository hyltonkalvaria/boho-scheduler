import { authStore } from './authStore.svelte.js';

const GOOGLE_API_BASE = 'https://www.googleapis.com/calendar/v3';

async function request(endpoint, options = {}) {
    if (!authStore.accessToken) {
        throw new Error('Not authenticated');
    }

    const res = await fetch(`${GOOGLE_API_BASE}${endpoint}`, {
        ...options,
        headers: {
            ...options.headers,
            'Authorization': `Bearer ${authStore.accessToken}`,
            'Content-Type': 'application/json'
        }
    });

    if (!res.ok) {
        const error = await res.json();
        if (res.status === 401) {
            import('./authStore.svelte.js').then(m => m.logout());
        }
        throw new Error(error.error.message || 'API request failed');
    }

    if (res.status === 204) return null;
    return res.json();
}

export const calendarService = {
    async listCalendars() {
        return request('/users/me/calendarList');
    },

    async getEvents(calendarId, timeMin = new Date().toISOString()) {
        const params = new URLSearchParams({
            timeMin,
            singleEvents: 'true',
            orderBy: 'startTime'
        });
        return request(`/calendars/${encodeURIComponent(calendarId)}/events?${params}`);
    },

    async createEvent(calendarId, event) {
        return request(`/calendars/${encodeURIComponent(calendarId)}/events`, {
            method: 'POST',
            body: JSON.stringify(event)
        });
    },

    async updateEvent(calendarId, eventId, event) {
        return request(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`, {
            method: 'PATCH',
            body: JSON.stringify(event)
        });
    },

    async deleteEvent(calendarId, eventId) {
        return request(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`, {
            method: 'DELETE'
        });
    }
};
