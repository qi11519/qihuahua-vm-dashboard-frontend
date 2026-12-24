<script lang="ts">
	import { page } from '$app/state';
</script>

<main class="grid min-h-screen place-items-center p-4 text-center">
	<div>
		<h1 class="text-xl font-semibold">
			{page.status === 404 ? 'Page not found' : 'Something went wrong'}
		</h1>
		<p class="mt-2 text-muted">{page.error?.message}</p>
		<button
			onclick={() => location.reload()}
			class="mt-6 cursor-pointer rounded-lg bg-ink px-4 py-2 text-page"
		>
			Try again
		</button>
	</div>
</main>
