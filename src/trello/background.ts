/** Websites can't run while they're closed. The iPhone app's version is `background.ios.ts`. */
export function listenForRefresh() {}
export function refreshWith(_sync: () => Promise<void>): () => void {
  return () => {};
}
