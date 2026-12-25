<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { toast } from '#lib/toast.svelte.ts';
</script>

<!-- Always on the page, so screen readers announce new messages. -->
<div role="status" class="pointer-events-none fixed inset-4 z-50 flex items-center justify-center">
	{#if toast.current}
		<p
			class="flex items-center gap-3 rounded-xl border border-line bg-surface px-6 py-4 text-lg shadow-2xl"
		>
			{#if toast.current.kind === 'problem'}
				<span class="text-critical"><CircleX size={24} /></span>
			{:else}
				<span class="text-good"><CircleCheck size={24} /></span>
			{/if}
			{toast.current.text}
		</p>
	{/if}
</div>
