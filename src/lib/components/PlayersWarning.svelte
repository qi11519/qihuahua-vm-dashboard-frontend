<script lang="ts">
	/** Null means the player list is unavailable. */
	let { players }: { players: string[] | null } = $props();
</script>

<p class="mt-3 text-sm">
	{#if players === null}
		The player list is unavailable. Anyone playing will be disconnected.
	{:else if players.length === 0}
		Nobody is online.
	{:else}
		<strong>{players.join(', ')}</strong>
		{players.length === 1 ? 'is' : 'are'} online and will be disconnected.
	{/if}
</p>
