<script lang="ts">
	import Megaphone from '@lucide/svelte/icons/megaphone';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { announcement } from '#lib/announcement.svelte.ts';
	import { getAnnouncement } from '#lib/api.ts';
	import { formatClock, formatDay } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	$effect(() =>
		startPolling({
			load: getAnnouncement,
			everyMs: 60_000,
			onResult: (result) => (announcement.current = result),
			// Keeps the last one. The pages already say when the backend is down.
			onProblem: () => undefined
		})
	);

	const current = $derived(announcement.current);
	const warning = $derived(current?.style === 'warning');
	const Icon = $derived(warning ? TriangleAlert : Megaphone);
	const posted = $derived(current && Date.parse(current.postedAt));
</script>

<div role="status">
	{#if current && posted}
		<section
			aria-label="Announcement"
			class={[
				'mb-4 flex items-start gap-3 rounded-xl border px-4 py-3',
				warning ? 'border-warning bg-warning/10' : 'border-accent bg-accent/10'
			]}
		>
			<span class={['mt-0.5 shrink-0', warning ? 'text-warning' : 'text-accent']}>
				<Icon size={18} />
			</span>
			<div class="min-w-0">
				<p class="font-semibold wrap-anywhere">{current.message}</p>
				<p class="text-sm text-muted">Posted {formatDay(posted)}, {formatClock(posted)}</p>
			</div>
		</section>
	{/if}
</div>
