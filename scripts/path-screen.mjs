// Offline only. Compare actual generated inventories before and after replay
// with independently reviewed sibling controls. Never drop mandatory groups
// from a locked report or treat an untested replacement as eligible.
import { screenHistory } from './history-screen.mjs';

export function screenPaths(site, initial, regenerated, evidence) {
  const before = screenHistory(site, initial, evidence);
  const after = screenHistory(site, regenerated, evidence);
  const retained = new Set(after.map(r => r.edited));
  const removed = before.filter(r => !retained.has(r.edited));
  const blocked = after.filter(r => r.status !== 'eligible');
  const unexplained = removed.filter(r => r.status !== 'refuted');
  const ready = after.length > 0 && !blocked.length && !unexplained.length;
  return { ready, removed, blocked, unexplained };
}
