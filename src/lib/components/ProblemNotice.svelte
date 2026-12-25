<script lang="ts">
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

	let { text, retrying = true }: { text: string; retrying?: boolean } = $props();
</script>

<p role="alert" class="mb-4 flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm">
	<span class="text-warning"><TriangleAlert size={18} /></span>
	{text}{#if retrying}&nbsp;Trying again automatically.{/if}
</p>
