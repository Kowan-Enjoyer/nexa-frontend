"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * `blob:` URLs, shared per Blob and revoked when nothing uses them anymore,
 * so previews and downloads don't leak memory.
 */
const entries = new Map<Blob, { url: string; users: number }>();

function retain(blob: Blob): () => void {
  let entry = entries.get(blob);
  if (!entry) {
    entry = { url: URL.createObjectURL(blob), users: 0 };
    entries.set(blob, entry);
  }
  entry.users += 1;
  const held = entry;
  return () => {
    held.users -= 1;
    if (held.users === 0) {
      URL.revokeObjectURL(held.url);
      entries.delete(blob);
    }
  };
}

const noBlob = () => () => {};
const none = () => undefined;

/**
 * A `blob:` URL for `blob` while the calling component is visible.
 *
 * The URL is created when React subscribes (after render), not during render:
 * with Next.js Cache Components a hidden page keeps its state but drops its
 * subscriptions and effects, and re-runs them when shown again. A URL made
 * during render would be revoked on hide and never recreated.
 */
export function useObjectUrl(
  blob: Blob | null | undefined,
): string | undefined {
  const subscribe = useCallback(
    // React re-reads the snapshot right after subscribing, so no notify needed.
    () => (blob ? retain(blob) : noBlob()),
    [blob],
  );
  const getSnapshot = useCallback(
    () => (blob ? entries.get(blob)?.url : undefined),
    [blob],
  );
  return useSyncExternalStore(subscribe, getSnapshot, none);
}
