<script>
    import { onMount } from 'svelte';

    /**
     * @typedef {Object} Props
     * @property {Object} [event] - The event to edit (null for new event)
     * @property {Function} onSave
     * @property {Function} onClose
     * @property {boolean} isSaving
     */

    /** @type {Props} */
    let { event = null, onSave, onClose, isSaving = false } = $props();

    let summary = $state('');
    let location = $state('');
    let description = $state('');
    let startDate = $state('');
    let startTime = $state('');
    let endDate = $state('');
    let endTime = $state('');
    let isAllDay = $state(false);

    onMount(() => {
        if (event) {
            summary = event.summary || '';
            location = event.location || '';
            description = event.description || '';
            const start = event.start?.dateTime || event.start?.date;
            const end = event.end?.dateTime || event.end?.date;
            isAllDay = !!event.start?.date;

            if (start) {
                const s = new Date(start);
                startDate = s.toISOString().split('T')[0];
                if (!isAllDay) startTime = s.toTimeString().split(' ')[0].substring(0, 5);
            }
            if (end) {
                const e = new Date(end);
                endDate = e.toISOString().split('T')[0];
                if (!isAllDay) endTime = e.toTimeString().split(' ')[0].substring(0, 5);
            }
        } else {
            // Default to today
            const today = new Date().toISOString().split('T')[0];
            startDate = today;
            endDate = today;
            startTime = "12:00";
            endTime = "13:00";
        }
    });

    function handleSubmit() {
        const payload = {
            summary,
            location,
            description,
            start: isAllDay 
                ? { date: startDate } 
                : { dateTime: `${startDate}T${startTime}:00Z` }, // Note: Simplification to UTC for now
            end: isAllDay 
                ? { date: endDate } 
                : { dateTime: `${endDate}T${endTime}:00Z` }
        };
        onSave(payload);
    }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
    <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <header class="p-6 border-b border-zinc-100 flex justify-between items-center">
            <h2 class="text-xl font-bold text-zinc-900">{event ? 'Edit Event' : 'New Event'}</h2>
            <button onclick={onClose} class="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
        </header>

        <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="p-6 space-y-4 overflow-y-auto">
            <div>
                <label for="summary" class="block text-sm font-medium text-zinc-700 mb-1">Subject</label>
                <input id="summary" type="text" bind:value={summary} required class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" placeholder="e.g. Rehearsal" />
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div class="col-span-2">
                    <label class="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" bind:checked={isAllDay} class="rounded text-teal-600 focus:ring-teal-500" />
                        <span class="text-sm font-medium text-zinc-700">All Day Event</span>
                    </label>
                </div>

                <div>
                    <label for="startDate" class="block text-sm font-medium text-zinc-700 mb-1">Start Date</label>
                    <input id="startDate" type="date" bind:value={startDate} required class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" />
                </div>
                {#if !isAllDay}
                    <div>
                        <label for="startTime" class="block text-sm font-medium text-zinc-700 mb-1">Start Time</label>
                        <input id="startTime" type="time" bind:value={startTime} required={!isAllDay} class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" />
                    </div>
                {/if}

                <div>
                    <label for="endDate" class="block text-sm font-medium text-zinc-700 mb-1">End Date</label>
                    <input id="endDate" type="date" bind:value={endDate} required class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" />
                </div>
                {#if !isAllDay}
                    <div>
                        <label for="endTime" class="block text-sm font-medium text-zinc-700 mb-1">End Time</label>
                        <input id="endTime" type="time" bind:value={endTime} required={!isAllDay} class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" />
                    </div>
                {/if}
            </div>

            <div>
                <label for="location" class="block text-sm font-medium text-zinc-700 mb-1">Location</label>
                <input id="location" type="text" bind:value={location} class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" placeholder="e.g. Band Camp" />
            </div>

            <div>
                <label for="description" class="block text-sm font-medium text-zinc-700 mb-1">Description</label>
                <textarea id="description" bind:value={description} rows="3" class="w-full rounded-lg border-zinc-300 focus:border-teal-500 focus:ring-teal-500" placeholder="Additional details..."></textarea>
            </div>

            <div class="pt-4 flex justify-end gap-3">
                <button type="button" onclick={onClose} class="px-4 py-2 text-zinc-700 font-semibold hover:bg-zinc-100 rounded-lg transition-colors">Cancel</button>
                <button type="submit" disabled={isSaving} class="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50">
                    {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>
        </form>
    </div>
</div>
