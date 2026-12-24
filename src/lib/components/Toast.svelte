<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { toast } from '#lib/toast.svelte.ts';
</script>

<!-- Always on the page, so screen readers announce new messages. -->
<div
	role="status"
	class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:left-auto sm:justify-end"
>
	{#if toast.current}
		<p
			class="flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm shadow-lg"
		>
			{#if toast.current.kind === 'problem'}
				<span class="text-critical"><CircleX size={16} /></span>
			{:else}
				<span class="text-good"><CircleCheck size={16} /></span>
			{/if}
			{toast.current.text}
		</p>
	{/if}
</div>
