/** The search input, so other parts of the app (the welcome card) can send focus to it. */
export const searchInput: { current: HTMLInputElement | null } = { current: null };

export function focusSearch(): void {
  searchInput.current?.focus();
}
