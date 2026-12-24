const VISIBLE_MS = 4_000;

let message = $state<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

export const toast = {
	get message() {
		return message;
	},
	/** Shows a short message. A new one replaces the old one. */
	show(text: string) {
		clearTimeout(timer);
		message = text;
		timer = setTimeout(() => (message = undefined), VISIBLE_MS);
	}
};
