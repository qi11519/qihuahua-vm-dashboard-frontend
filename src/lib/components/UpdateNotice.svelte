<script lang="ts">
	import { updated } from '$app/state';
</script>

<!-- Always on the page, so screen readers announce it. -->
<div
	role="status"
	class="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center sm:left-auto sm:justify-end"
>
	{#if updated.current}
		<div
			class="pointer-events-auto flex items-center gap-4 rounded-lg border border-accent bg-surface py-2 pr-2 pl-4 text-sm shadow-lg"
		>
			<p>A new version is ready</p>
			<button
				onclick={() => location.reload()}
				class="cursor-pointer rounded-lg bg-accent px-4 py-2 font-medium text-page"
			>
				Refresh
			</button>
		</div>
	{/if}
</div>
