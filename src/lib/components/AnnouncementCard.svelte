<script lang="ts">
	import { announcement } from '#lib/announcement.svelte.ts';
	import { ApiError, postAnnouncement, removeAnnouncement, type Announcement } from '#lib/api.ts';
	import { formatClock, formatDay } from '#lib/format.ts';
	import { toast } from '#lib/toast.svelte.ts';

	const MAX_LENGTH = 200;
	const styles = [
		{ id: 'info', label: 'Info (blue)' },
		{ id: 'warning', label: 'Warning (yellow)' }
	] as const;
	const times = [
		{ hours: 1, label: 'After 1 hour' },
		{ hours: 6, label: 'After 6 hours' },
		{ hours: 24, label: 'After 24 hours' },
		{ hours: 168, label: 'After 7 days' },
		{ hours: null, label: 'When I remove it' }
	];

	let message = $state('');
	let style = $state<Announcement['style']>('info');
	let hours = $state<number | null>(24);
	let busy = $state(false);

	const current = $derived(announcement.current);
	const ends = $derived(current?.expiresAt ? Date.parse(current.expiresAt) : null);
	/** The message is a single line. */
	const text = $derived(message.replace(/\s+/g, ' ').trim());

	async function save(change: () => Promise<void>, done: string) {
		busy = true;
		try {
			await change();
			toast.show(done);
			return true;
		} catch (error) {
			const status = error instanceof ApiError ? error.status : undefined;
			toast.show(
				status === 401
					? 'You are logged out. Log in and try again.'
					: status === 429
						? 'Too many changes. Try again in a minute.'
						: 'Could not save the announcement. Try again.',
				'problem'
			);
			return false;
		} finally {
			busy = false;
			// If this fails, the box catches up within a minute.
			await announcement.refresh().catch(() => undefined);
		}
	}

	async function post(event: SubmitEvent) {
		event.preventDefault();
		const saved = await save(() => postAnnouncement(text, style, hours), 'Announcement posted');
		if (saved) message = '';
	}

	const field =
		'mt-1 w-full rounded-lg border border-line bg-page px-3 py-2 text-ink focus:outline-2 focus:outline-accent';
	const button =
		'cursor-pointer rounded-lg px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40';
</script>

<section class="rounded-xl border border-line bg-surface p-4" aria-labelledby="announcement">
	<h2 id="announcement" class="text-sm text-muted">Announcement</h2>
	{#if current}
		<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
			<div class="min-w-0">
				<p class="wrap-anywhere">{current.message}</p>
				<p class="text-sm text-muted">
					{ends
						? `Disappears ${formatDay(ends)}, ${formatClock(ends)}`
						: 'Stays until you remove it'}
				</p>
			</div>
			<button
				class={[button, 'border border-line hover:bg-line']}
				disabled={busy}
				onclick={() => save(removeAnnouncement, 'Announcement removed')}
			>
				Remove
			</button>
		</div>
	{:else}
		<p class="mt-3 text-sm text-muted">Nothing is posted. Visitors see no message.</p>
	{/if}
	<form onsubmit={post} class="mt-4 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
		<label class="sm:col-span-2">
			<span class="flex justify-between">
				Message
				<span class="text-muted">{message.length} / {MAX_LENGTH}</span>
			</span>
			<textarea
				bind:value={message}
				maxlength={MAX_LENGTH}
				rows="2"
				placeholder="Core Keeper restarts at 9pm"
				class={field}></textarea>
		</label>
		<label>
			Style
			<select bind:value={style} class={field}>
				{#each styles as { id, label } (id)}
					<option value={id}>{label}</option>
				{/each}
			</select>
		</label>
		<label>
			Disappears
			<select bind:value={hours} class={field}>
				{#each times as { hours: value, label } (label)}
					<option {value}>{label}</option>
				{/each}
			</select>
		</label>
		<div class="flex flex-wrap items-center gap-3 sm:col-span-2">
			<button class={[button, 'bg-accent font-medium text-page']} disabled={busy || !text}>
				{current ? 'Replace' : 'Post'}
			</button>
			<p class="text-muted">Everyone can read it, without logging in.</p>
		</div>
	</form>
</section>
