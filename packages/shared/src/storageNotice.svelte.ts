// The once-per-device "Saved only on this device" notice. `StorageNotice.svelte`
// (in an app's root +layout.svelte) shows it when `showStorageNotice()` is called:
// when the teacher opens the list of saved boards, or adds a photo. Apps without
// StorageNotice in their layout never show it, and calling this there marks nothing.
// Whether it has been seen is kept in localStorage (`<id>:storage-notice-seen`),
// deliberately outside `stateNames`, so a backup never carries it.
import { storageKey } from "./app.ts";

const seenKey = () => storageKey("storage-notice-seen");

export const storageNotice = $state({ open: false });

/** Show the notice, unless it has been seen on this device (or storage is blocked). */
export function showStorageNotice() {
  try {
    if (localStorage.getItem(seenKey()) === null) storageNotice.open = true;
  } catch {
    // Storage blocked: nothing is kept anyway, and it would show every time.
  }
}

/** Close the notice and remember it was seen. */
export function closeStorageNotice() {
  storageNotice.open = false;
  try {
    localStorage.setItem(seenKey(), String(Date.now()));
  } catch {
    // It may show again next time; nothing else to do.
  }
}
