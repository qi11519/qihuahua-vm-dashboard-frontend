<script lang="ts">
	interface Props {
		headings: string[];
		/** The first cell of each row is its time. */
		rows: string[][];
	}

	let { headings, rows }: Props = $props();
</script>

<details class="mt-3 rounded-xl border border-line bg-surface text-sm">
	<summary class="cursor-pointer px-4 py-2.5 text-muted">Show as a table</summary>
	<div class="max-h-96 overflow-auto border-t border-line">
		<table class="w-full text-left whitespace-nowrap tabular-nums">
			<thead class="sticky top-0 bg-surface text-muted">
				<tr>
					{#each headings as heading (heading)}
						<th scope="col" class="px-4 py-2 font-normal">{heading}</th>
					{/each}
				</tr>
			</thead>
			<tbody class="divide-y divide-line">
				{#each rows as row (row[0])}
					<tr>
						{#each row as cell, index (index)}
							<td class="px-4 py-2">{cell}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</details>
