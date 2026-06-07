<script>
    import { login, logout, authStore } from '$lib/authStore.svelte.js';

    async function handleLogin() {
        await login();
    }

    async function handleLogout() {
        await logout();
    }
</script>

<div class="flex flex-col items-end gap-2">
    {#if !authStore.isAuthenticated}
        <button
            onclick={handleLogin}
            disabled={authStore.loading}
            class="bg-white hover:bg-zinc-50 text-zinc-700 font-semibold py-2 px-5 border border-zinc-300 rounded-2xl shadow-sm flex items-center justify-center transition-all disabled:opacity-50"
        >
            <svg class="w-5 h-5 mr-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039L38.804 9.81C34.553 5.822 29.582 3.5 24 3.5C11.734 3.5 1.5 13.734 1.5 26S11.734 48.5 24 48.5c12.266 0 22.5-10.234 22.5-22.5c0-1.562-.153-3.085-.421-4.551L43.611 20.083z"></path><path fill="#FF3D00" d="M6.306 14.691L14.691 6.306C12.443 4.059 9.582 2.5 6.5 2.5C4.234 2.5 2.5 4.234 2.5 6.5S4.234 10.5 6.5 10.5c3.082 0 5.943 1.559 8.191 3.809z"></path><path fill="#4CAF50" d="M24 48.5c5.582 0 10.553-2.322 14.804-6.31L31.039 34.19C28.918 36.039 26.059 37 24 37c-5.223 0-9.649-3.343-11.303-7.786L4.893 36.31A22.464 22.464 0 0 0 24 48.5z"></path><path fill="#1976D2" d="M43.611 20.083H24v8h11.303c-.792 2.237-2.231 4.16-4.087 5.571l7.765 7.765c4.71-4.1 7.42-10.199 7.42-17.336c0-1.562-.153-3.085-.421-4.551z"></path></svg>
            {authStore.loading ? 'Authenticating...' : 'Sign in with Google'}
        </button>
    {:else}
        <div class="flex items-center gap-4 bg-teal-50/50 py-1.5 px-4 rounded-full border border-teal-100">
            <span class="text-xs font-bold text-teal-800 tracking-tight">{authStore.user?.email}</span>
            <button
                onclick={handleLogout}
                class="text-xs font-black text-teal-600 hover:text-teal-800 uppercase tracking-widest transition-colors"
            >
                Logout
            </button>
        </div>
    {/if}
</div>
