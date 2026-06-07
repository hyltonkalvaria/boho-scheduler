<script>
    import GoogleLogin from '$lib/components/GoogleLogin.svelte';
    import { authStore } from '$lib/authStore.svelte.js';
    import { calendarService } from '$lib/calendarService';
    import { draftStore, loadUserData, saveSettings, updateDrafts } from '$lib/draftStore.svelte.js';
    import { SvelteSet } from 'svelte/reactivity';

    // UI State
    let calendars = $state([]);
    let selectedCalendarId = $state('');
    let events = $state([]);
    let loading = $state(false);
    let isSyncing = $state(false);
    let selectedIndices = $state(new SvelteSet());

    const TIMEZONE = 'America/Los_Angeles';

    $effect(() => {
        if (authStore.isAuthenticated) {
            loadCalendars();
            loadUserData();
        } else {
            calendars = []; events = []; selectedCalendarId = '';
        }
    });

    // Auto-save anchors when they change
    $effect(() => {
        if (authStore.isAuthenticated && !draftStore.loading) {
            saveSettings();
        }
    });

    // Re-calculate the grid whenever live events or draft items change
    $effect(() => {
        refreshGrid();
    });

    let liveEvents = $state([]);

    function refreshGrid() {
        events = [...liveEvents, ...draftStore.items].sort((a, b) => 
            new Date(a.startDate + 'T' + a.startTime) - new Date(b.startDate + 'T' + b.startTime)
        );
    }

    async function loadCalendars() {
        try {
            const data = await calendarService.listCalendars();
            calendars = data.items || [];
            if (calendars.length > 0) {
                const boclub = calendars.find(c => c.summary.toLowerCase().includes('boho') || c.summary.toLowerCase().includes('band'));
                selectedCalendarId = boclub ? boclub.id : 'primary';
                loadEvents();
            }
        } catch (e) {}
    }

    async function loadEvents() {
        if (!selectedCalendarId) return;
        loading = true;
        try {
            const now = new Date();
            const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString();
            const data = await calendarService.getEvents(selectedCalendarId, startOfYear);
            liveEvents = (data.items || []).map(e => {
                const isAllDay = !!e.start.date;
                const start = parseToPacific(e.start.dateTime || e.start.date, isAllDay);
                const end = parseToPacific(e.end.dateTime || e.end.date, isAllDay);
                const baseData = { summary: e.summary || '', startDate: start.date, startTime: start.time || '12:00', endDate: end.date, endTime: end.time || '13:00', allDay: isAllDay, location: e.location || '', description: e.description || '' };
                return { id: e.id, ...baseData, isDraft: false, original: { ...baseData } };
            });
        } catch (e) {} finally { loading = false; }
    }

    function parseToPacific(dateTimeStr, isAllDay) {
        if (!dateTimeStr) return { date: '', time: '' };
        if (isAllDay) return { date: dateTimeStr, time: '' };
        const date = new Date(dateTimeStr);
        const d = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
        const t = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
        return { date: d, time: t };
    }

    function createEventObject(item) {
        const isAllDay = item.allDay;
        return {
            summary: item.summary, location: item.location, description: item.description,
            start: isAllDay ? { date: item.startDate } : { dateTime: `${item.startDate}T${item.startTime}:00`, timeZone: TIMEZONE },
            end: isAllDay ? { date: item.endDate } : { dateTime: `${item.endDate}T${item.endTime}:00`, timeZone: TIMEZONE }
        };
    }

    function checkModified(event) {
        if (event.isDraft || !event.original) return false;
        const o = event.original;
        return event.summary !== o.summary || event.startDate !== o.startDate || event.startTime !== o.startTime || 
               event.allDay !== o.allDay || event.location !== o.location || event.description !== o.description;
    }

    async function handleAction(action) {
        const indices = Array.from(selectedIndices);
        if (action === 'sync') {
            const toSync = indices.length > 0 ? indices.map(i => events[i]) : events.filter(e => e.isDraft || checkModified(e));
            isSyncing = true;
            try {
                for (let event of toSync) {
                    if (event.isDraft) {
                        await calendarService.createEvent(selectedCalendarId, createEventObject(event));
                        await updateDrafts(draftStore.items.filter(d => d.id !== event.id));
                    } else {
                        await calendarService.updateEvent(selectedCalendarId, event.id, createEventObject(event));
                    }
                }
                selectedIndices.clear(); await loadEvents();
            } catch (e) { alert(e.message); } finally { isSyncing = false; }
        } else if (action === 'delete') {
            if (!confirm('Delete selected?')) return;
            for (let i of indices) {
                const e = events[i];
                if (!e.isDraft) await calendarService.deleteEvent(selectedCalendarId, e.id);
                else await updateDrafts(draftStore.items.filter(d => d.id !== e.id));
            }
            selectedIndices.clear(); await loadEvents();
        }
    }

    function generateSeason() {
        const base = new Date(draftStore.anchorEncampment);
        const newDrafts = draftStore.rules.map(r => {
            const d = new Date(base);
            d.setDate(d.getDate() + r.offset);
            const dateStr = d.toISOString().split('T')[0];
            return { summary: r.summary, startDate: dateStr, startTime: r.start, endDate: dateStr, endTime: r.end, allDay: false, location: r.loc, description: '', isDraft: true };
        });
        updateDrafts([...draftStore.items, ...newDrafts]);
    }

    function updateField(i, field, value) {
        const event = events[i];
        event[field] = value;
        if (field === 'startDate') event.endDate = value;
        if (event.isDraft) updateDrafts([...draftStore.items]);
    }
</script>

<div class="min-h-screen bg-zinc-50 font-sans text-sm pb-20">
    <header class="bg-white border-b border-zinc-200 sticky top-0 z-30 shadow-sm">
        <div class="max-w-[1600px] mx-auto px-6 py-4 flex justify-between items-center text-zinc-900 font-medium">
            <div class="flex items-center gap-6">
                <h1 class="text-2xl font-black text-teal-900 tracking-tighter">Boclub Scheduler</h1>
                {#if authStore.isAuthenticated}
                    <div class="h-8 w-px bg-zinc-200"></div>
                    <div class="flex items-center gap-4">
                        <div class="flex flex-col">
                            <label class="text-[10px] font-bold text-zinc-400 uppercase">Encampment Sat</label>
                            <input type="date" bind:value={draftStore.anchorEncampment} class="border-none p-0 text-sm font-bold text-zinc-700 focus:ring-0 bg-transparent cursor-pointer hover:text-teal-600 transition-colors" />
                        </div>
                        <div class="flex flex-col">
                            <label class="text-[10px] font-bold text-zinc-400 uppercase">Spring Jinks</label>
                            <input type="date" bind:value={draftStore.anchorSpringJinks} class="border-none p-0 text-sm font-bold text-zinc-700 focus:ring-0 bg-transparent cursor-pointer hover:text-teal-600 transition-colors" />
                        </div>
                        <button onclick={generateSeason} class="bg-teal-600 hover:bg-teal-700 text-white font-bold px-5 py-2 rounded-xl shadow-lg transition-all ml-2">Generate Season</button>
                    </div>
                {/if}
            </div>
            <GoogleLogin />
        </div>
    </header>

    <main class="max-w-[1600px] mx-auto p-6">
        {#if authStore.isAuthenticated}
            <div class="flex justify-between items-center mb-6">
                <div class="flex items-center gap-3">
                    <select bind:value={selectedCalendarId} onchange={loadEvents} class="rounded-xl border-zinc-200 shadow-sm focus:ring-teal-500 bg-white font-bold text-zinc-600">
                        {#each calendars as c}<option value={c.id}>{c.summary}</option>{/each}
                    </select>
                    <button onclick={loadEvents} class="p-2 text-zinc-400 hover:text-teal-600 transition-all"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg></button>
                </div>
                
                <div class="flex gap-2">
                    {#if selectedIndices.size > 0}
                        <button onclick={() => handleAction('delete')} class="bg-red-50 text-red-600 font-bold px-6 py-2.5 rounded-xl border border-red-200 hover:bg-red-100 transition-all">Delete {selectedIndices.size}</button>
                        <button onclick={() => handleAction('sync')} class="bg-teal-600 text-white font-bold px-8 py-2.5 rounded-xl shadow-lg hover:bg-teal-700 transition-all">Sync Selected</button>
                    {:else}
                        <button onclick={() => { updateDrafts([...draftStore.items, { summary: 'New Rehearsal', startDate: draftStore.anchorEncampment, startTime: '19:00', endDate: draftStore.anchorEncampment, endTime: '21:00', allDay: false, location: '', description: '', isDraft: true }]); }} class="bg-white text-zinc-700 font-bold px-6 py-2.5 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all">+ Add Weekly Rehearsal</button>
                        <button onclick={() => handleAction('sync')} disabled={isSyncing || !events.some(e => e.isDraft || checkModified(e))} class="bg-zinc-900 text-white font-bold px-8 py-2.5 rounded-xl shadow-lg disabled:opacity-50 transition-all">Sync All Changes</button>
                    {/if}
                </div>
            </div>

            <div class="bg-white rounded-3xl border border-zinc-200 shadow-xl overflow-hidden min-h-[400px]">
                {#if draftStore.loading || (loading && events.length === 0)}
                    <div class="flex flex-col items-center justify-center py-20">
                        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mb-4"></div>
                        <p class="text-zinc-400 font-bold uppercase tracking-widest text-[10px]">Loading Cloud Data...</p>
                    </div>
                {:else}
                    <table class="w-full text-left table-fixed border-collapse">
                        <thead>
                            <tr class="bg-zinc-50/80 border-b border-zinc-100">
                                <th class="w-12 px-4 py-4 text-center"><input type="checkbox" onchange={e => { if (e.target.checked) events.forEach((e,i) => selectedIndices.add(i)); else selectedIndices.clear(); }} class="rounded text-teal-600 focus:ring-teal-500" /></th>
                                <th class="w-24 px-2 py-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">Status</th>
                                <th class="w-1/4 px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Subject</th>
                                <th class="w-40 px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Date</th>
                                <th class="w-20 px-2 py-4 text-center text-[10px] font-black uppercase tracking-widest text-zinc-400">All Day</th>
                                <th class="w-28 px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Start</th>
                                <th class="w-28 px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">End</th>
                                <th class="w-1/6 px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Location</th>
                                <th class="px-2 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Notes</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-zinc-50">
                            {#each events as event, i}
                                {@const isMod = checkModified(event)}
                                <tr class="transition-all {event.isDraft ? 'bg-amber-50/20' : isMod ? 'bg-blue-50/20' : ''} {selectedIndices.has(i) ? 'bg-teal-50/40' : ''}">
                                    <td class="px-4 py-3 text-center"><input type="checkbox" checked={selectedIndices.has(i)} onchange={() => { if (selectedIndices.has(i)) selectedIndices.delete(i); else selectedIndices.add(i); }} class="rounded text-teal-600 focus:ring-teal-500" /></td>
                                    <td class="px-2 py-3 text-center">
                                        <span class="px-2 py-0.5 rounded-full text-[9px] font-black border uppercase {event.isDraft ? 'bg-amber-100 text-amber-700 border-amber-200' : isMod ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-teal-100 text-teal-700 border-teal-200'}">
                                            {event.isDraft ? 'Draft' : isMod ? 'Modified' : 'Live'}
                                        </span>
                                    </td>
                                    <td class="px-1 py-1"><input type="text" bind:value={event.summary} oninput={e => updateField(i, 'summary', e.target.value)} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5 font-bold text-zinc-800" /></td>
                                    <td class="px-1 py-1"><input type="date" value={event.startDate} oninput={e => updateField(i, 'startDate', e.target.value)} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5" /></td>
                                    <td class="px-1 py-1 text-center"><input type="checkbox" bind:checked={event.allDay} onchange={e => updateField(i, 'allDay', e.target.checked)} class="rounded text-teal-600 focus:ring-teal-500" /></td>
                                    <td class="px-1 py-1"><input type="time" bind:value={event.startTime} oninput={e => updateField(i, 'startTime', e.target.value)} disabled={event.allDay} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5 disabled:opacity-5" /></td>
                                    <td class="px-1 py-1"><input type="time" bind:value={event.endTime} oninput={e => updateField(i, 'endTime', e.target.value)} disabled={event.allDay} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5 disabled:opacity-5" /></td>
                                    <td class="px-1 py-1"><input type="text" bind:value={event.location} oninput={e => updateField(i, 'location', e.target.value)} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5 text-zinc-600" /></td>
                                    <td class="px-1 py-1"><input type="text" bind:value={event.description} oninput={e => updateField(i, 'description', e.target.value)} class="w-full bg-transparent border-none focus:ring-2 focus:ring-teal-500/20 rounded-lg px-2 py-1.5 text-zinc-500 italic placeholder:text-zinc-300" placeholder="Optional notes..." /></td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                {/if}
            </div>
        {:else}
            <div class="bg-white p-20 rounded-[3rem] border border-zinc-200 shadow-2xl text-center max-w-2xl mx-auto mt-20">
                <div class="w-24 h-24 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-8"><svg class="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>
                <h2 class="text-3xl font-black text-zinc-900 mb-4 tracking-tight">Boho Scheduler</h2>
                <p class="text-zinc-500 text-lg mb-10 px-10 leading-relaxed">Connect your Google account to automatically generate and sync the band season schedule.</p>
                <div class="flex justify-center scale-110"><GoogleLogin /></div>
            </div>
        {/if}
    </main>
</div>
