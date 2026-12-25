<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { getAdminOverview } from '#lib/api.ts';
	import { findAttention, type AttentionItem } from '#lib/attention.ts';
	import { startPolling } from '#lib/polling.ts';

	const links = {
		maintenance: resolve('/(dashboard)/maintenance'),
		monitoring: resolve('/(dashboard)/monitoring'),
		'game-servers': resolve('/(dashboard)/game-servers')
	};

	let items = $state.raw<AttentionItem[]>([]);

	$effect(() =>
		startPolling({
			load: getAdminOverview,
			everyMs: 60_000,
			onResult: (result) => (items = findAttention(result)),
			// The page already says when the backend does not respond.
			onProblem: () => undefined
		})
	);
</script>

{#if items.length > 0}
	<section class="mb-4 rounded-xl border border-warning bg-surface" aria-labelledby="attention">
		<h2 id="attention" class="flex items-center gap-2 px-4 pt-4 pb-2 font-semibold">
			<span class="text-warning"><TriangleAlert size={16} /></span>
			Needs attention
		</h2>
		<ul class="pb-2">
			{#each items as { text, page } (text)}
				<li>
					<a
						href={links[page]}
						class="flex items-center justify-between gap-3 px-4 py-2 text-sm hover:bg-line"
					>
						{text}
						<ChevronRight size={16} />
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}
