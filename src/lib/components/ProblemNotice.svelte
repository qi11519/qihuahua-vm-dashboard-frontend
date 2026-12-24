<script lang="ts">
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

	let { text }: { text: string } = $props();
</script>

<p role="alert" class="mb-6 flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm">
	<span class="text-warning"><TriangleAlert size={18} /></span>
	{text} Trying again automatically.
</p>
