/**
 * Drag the items of a list or grid into a new order (edit mode).
 *
 * A mouse drags as soon as it moves. A finger has to press and hold first, so a
 * swipe still scrolls a long list, except on the item's grip (an element marked
 * `data-drag-handle`, styled `touch-action: none`), which drags straight away. While
 * dragging, the picked-up item follows the
 * pointer and `order` holds the order to show, so the others make room (animate them
 * with `animate:flip`); nothing is saved until the item is dropped, then `onmove`.
 *
 * The list must be `position: relative` (items are measured from it) and each item
 * an element with `data-id`. Controls inside an item marked `data-no-drag` (buttons
 * that do their own thing) never start a drag.
 */
import { flushSync } from "svelte";

/** How long a finger holds still before the item lifts. */
const HOLD_MS = 250;
/** How far a pointer moves before it counts as moving (a mouse drag, a finger scroll). */
const SLOP_PX = 6;
/** Near the list's top or bottom edge, it scrolls while dragging. */
const EDGE_PX = 48;
const SCROLL_PX = 10;

type Press = {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  touch: boolean;
  timer?: ReturnType<typeof setTimeout>;
};

export class DragToReorder {
  /** Item ids in the order to show while dragging; null when not dragging. */
  order = $state<string[] | null>(null);
  /** The item being dragged. */
  dragId = $state<string | null>(null);

  #ids: () => string[];
  #enabled: () => boolean;
  #onmove: (from: number, to: number) => void;

  #list: HTMLElement | null = null;
  #press: Press | null = null;
  #item: HTMLElement | null = null;
  #grabX = 0;
  #grabY = 0;
  #x = 0;
  #y = 0;
  #frame = 0;
  #justDragged = false;

  constructor(options: {
    /** The items' ids, in their saved order. */
    ids: () => string[];
    /** Whether dragging is allowed right now (edit mode). */
    enabled: () => boolean;
    /** An item was dropped at a new place. */
    onmove: (from: number, to: number) => void;
  }) {
    this.#ids = options.ids;
    this.#enabled = options.enabled;
    this.#onmove = options.onmove;
  }

  /** Attach to the list: `{@attach drag.list}`. */
  list = (list: HTMLElement) => {
    this.#list = list;
    const pointerdown = (event: PointerEvent) => this.#pointerdown(event);
    const pointermove = (event: PointerEvent) => this.#pointermove(event);
    const pointerup = (event: PointerEvent) => this.#pointerup(event);
    // A held-down finger would otherwise scroll the list (or fire pointercancel).
    const touchmove = (event: TouchEvent) => {
      if (this.dragId) event.preventDefault();
    };
    // The tap that ends a drag isn't a tap on the item.
    const click = (event: MouseEvent) => {
      if (!this.#justDragged) return;
      this.#justDragged = false;
      event.preventDefault();
      event.stopPropagation();
    };
    // No native image drag, and no long-press menu, while editing.
    const block = (event: Event) => {
      if (this.#enabled()) event.preventDefault();
    };

    list.addEventListener("pointerdown", pointerdown);
    window.addEventListener("pointermove", pointermove);
    window.addEventListener("pointerup", pointerup);
    window.addEventListener("pointercancel", pointerup);
    list.addEventListener("touchmove", touchmove, { passive: false });
    list.addEventListener("click", click, true);
    list.addEventListener("dragstart", block);
    list.addEventListener("contextmenu", block);
    return () => {
      this.#cancel();
      list.removeEventListener("pointerdown", pointerdown);
      window.removeEventListener("pointermove", pointermove);
      window.removeEventListener("pointerup", pointerup);
      window.removeEventListener("pointercancel", pointerup);
      list.removeEventListener("touchmove", touchmove);
      list.removeEventListener("click", click, true);
      list.removeEventListener("dragstart", block);
      list.removeEventListener("contextmenu", block);
      this.#list = null;
    };
  };

  #pointerdown(event: PointerEvent) {
    if (!this.#enabled() || this.#press || this.dragId) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as Element;
    const handle = target.closest("[data-drag-handle]");
    if (!handle && target.closest("[data-no-drag]")) return;
    const item = target.closest<HTMLElement>("[data-id]");
    if (!item?.dataset.id) return;

    this.#justDragged = false;
    const touch = event.pointerType === "touch";
    this.#press = {
      id: item.dataset.id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      touch,
    };
    this.#x = event.clientX;
    this.#y = event.clientY;
    // The grip lifts at once; elsewhere on the item a finger holds first.
    if (handle) {
      this.#lift();
    } else if (touch) {
      this.#press.timer = setTimeout(() => this.#lift(), HOLD_MS);
    }
  }

  #pointermove(event: PointerEvent) {
    const press = this.#press;
    if (!press || event.pointerId !== press.pointerId) return;
    this.#x = event.clientX;
    this.#y = event.clientY;
    if (this.dragId) return;

    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    if (moved < SLOP_PX) return;
    // A finger that moves before the hold is scrolling; a mouse that moves drags.
    if (press.touch) this.#cancel();
    else this.#lift();
  }

  #pointerup(event: PointerEvent) {
    if (!this.#press || event.pointerId !== this.#press.pointerId) return;
    if (this.dragId) this.#drop();
    else this.#cancel();
  }

  /** Pick the pressed item up: from here it follows the pointer. */
  #lift() {
    const press = this.#press;
    const list = this.#list;
    if (!press || !list) return;
    clearTimeout(press.timer);
    const item = list.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(press.id)}"]`,
    );
    if (!item) return this.#cancel();

    this.#item = item;
    const { left, top } = this.#slotOnScreen(item);
    this.#grabX = press.x - left;
    this.#grabY = press.y - top;
    this.order = this.#ids();
    this.dragId = press.id;
    this.#justDragged = true;
    if (press.touch) navigator.vibrate?.(10);
    this.#frame = requestAnimationFrame(() => this.#step());
  }

  /** One animation frame of dragging: scroll near the edges, reorder, follow. */
  #step() {
    const list = this.#list;
    const item = this.#item;
    const order = this.order;
    if (!list || !item || !order || !this.dragId) return;

    const box = list.getBoundingClientRect();
    if (this.#y < box.top + EDGE_PX) list.scrollTop -= SCROLL_PX;
    else if (this.#y > box.bottom - EDGE_PX) list.scrollTop += SCROLL_PX;

    // Offsets ignore transforms, so items mid-animation still give their slots.
    const items = [...list.querySelectorAll<HTMLElement>("[data-id]")];

    // Where the dragged item's top left goes, in the list's own coordinates: under
    // the pointer, but kept within the items, so the list never grows a scroll bar.
    const left = Math.min(...items.map((el) => el.offsetLeft));
    const top = Math.min(...items.map((el) => el.offsetTop));
    const right = Math.max(
      ...items.map((el) => el.offsetLeft + el.offsetWidth),
    );
    const bottom = Math.max(
      ...items.map((el) => el.offsetTop + el.offsetHeight),
    );
    const x = clamp(
      this.#x - this.#grabX - box.left - list.clientLeft + list.scrollLeft,
      left,
      right - item.offsetWidth,
    );
    const y = clamp(
      this.#y - this.#grabY - box.top - list.clientTop + list.scrollTop,
      top,
      bottom - item.offsetHeight,
    );

    // The item under the dragged item's middle is where it goes.
    const middleX = x + item.offsetWidth / 2;
    const middleY = y + item.offsetHeight / 2;
    const to = items.findIndex(
      (el) =>
        middleX >= el.offsetLeft &&
        middleX < el.offsetLeft + el.offsetWidth &&
        middleY >= el.offsetTop &&
        middleY < el.offsetTop + el.offsetHeight,
    );
    const from = order.indexOf(this.dragId);
    if (to !== -1 && to !== from) {
      const next = order.filter((id) => id !== this.dragId);
      next.splice(to, 0, this.dragId);
      this.order = next;
      flushSync();
    }

    item.style.transform = `translate(${x - item.offsetLeft}px, ${y - item.offsetTop}px)`;
    this.#frame = requestAnimationFrame(() => this.#step());
  }

  /** Put the item down in its new place, and save the order. */
  #drop() {
    const id = this.dragId;
    const order = this.order;
    const item = this.#item;
    cancelAnimationFrame(this.#frame);
    if (id && order) {
      const from = this.#ids().indexOf(id);
      const to = order.indexOf(id);
      if (from !== -1 && from !== to) this.#onmove(from, to);
    }
    this.order = null;
    this.dragId = null;
    this.#press = null;
    this.#item = null;
    if (item) {
      // Glide into its slot instead of jumping.
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      item.style.transition = reduce ? "" : "transform 150ms ease-out";
      item.style.transform = "";
      const done = () => (item.style.transition = "");
      if (reduce) done();
      else setTimeout(done, 160);
    }
  }

  /** Let go without moving anything. */
  #cancel() {
    clearTimeout(this.#press?.timer);
    cancelAnimationFrame(this.#frame);
    if (this.#item) this.#item.style.transform = "";
    this.#press = null;
    this.#item = null;
    this.order = null;
    this.dragId = null;
  }

  /** Where an item's slot in the list is on screen (ignoring its drag transform). */
  #slotOnScreen(item: HTMLElement) {
    const list = this.#list!;
    const box = list.getBoundingClientRect();
    return {
      left: box.left + list.clientLeft + item.offsetLeft - list.scrollLeft,
      top: box.top + list.clientTop + item.offsetTop - list.scrollTop,
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}
