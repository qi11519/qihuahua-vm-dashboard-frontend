<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { ApiError, login } from '#lib/api.ts';
	import { toast } from '#lib/toast.svelte.ts';

	let username = $state('');
	let password = $state('');
	let busy = $state(false);
	let problem = $state<string>();

	const messages: Record<number, string> = {
		400: 'Enter your username and password.',
		401: 'Incorrect username or password.',
		429: 'Too many attempts. Wait 15 minutes, then try again.'
	};

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		problem = undefined;
		try {
			await login(username, password);
			await goto(resolve('/(dashboard)/dashboard'), { refreshAll: true });
			toast.show('Logged in');
		} catch (error) {
			password = '';
			problem =
				(error instanceof ApiError && messages[error.status]) ||
				'Could not log in. Check that the backend is running.';
		} finally {
			busy = false;
		}
	}

	const inputClass =
		'mt-1 w-full rounded-lg border border-line bg-page px-3 py-2 focus:outline-2 focus:outline-accent';
</script>

<svelte:head><title>Log in · Qihuahua VM</title></svelte:head>

<main class="grid min-h-screen place-items-center p-4">
	<form
		onsubmit={handleSubmit}
		class="w-full max-w-sm space-y-5 rounded-xl border border-line bg-surface p-6"
	>
		<div>
			<h1 class="text-xl font-semibold">Qihuahua VM</h1>
			<p class="mt-1 text-sm text-muted">Log in as the administrator.</p>
		</div>
		<label class="block text-sm">
			Username
			<input bind:value={username} autocomplete="username" required class={inputClass} />
		</label>
		<label class="block text-sm">
			Password
			<input
				bind:value={password}
				type="password"
				autocomplete="current-password"
				required
				class={inputClass}
			/>
		</label>
		{#if problem}
			<p role="alert" class="text-sm">{problem}</p>
		{/if}
		<button
			disabled={busy}
			class="w-full cursor-pointer rounded-lg bg-ink px-3 py-2 font-medium text-page disabled:opacity-60"
		>
			{busy ? 'Logging in…' : 'Log in'}
		</button>
		<a
			href={resolve('/(dashboard)/dashboard')}
			class="block text-center text-sm text-muted hover:text-ink"
		>
			Back to the dashboard
		</a>
	</form>
</main>
