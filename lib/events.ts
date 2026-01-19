type Listener = (payload?: any) => void;

const listeners: Record<string, Set<Listener>> = {};

export function onEvent(event: string, listener: Listener) {
  if (!listeners[event]) {
    listeners[event] = new Set();
  }
  listeners[event].add(listener);
  return () => offEvent(event, listener);
}

export function offEvent(event: string, listener: Listener) {
  const set = listeners[event];
  if (!set) return;
  set.delete(listener);
}

export function emitEvent(event: string, payload?: any) {
  const set = listeners[event];
  if (!set) return;
  set.forEach((listener) => {
    try {
      listener(payload);
    } catch (err) {
      console.warn(`event listener failed for ${event}`, err);
    }
  });
}
