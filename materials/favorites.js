// Keep the existing keys readable by older versions of the library.
const MATERIAL = 'martube-materials:favorites';
const GAME = 'pause-arcade:favorites';
const EVENT = 'martube:favorites-updated';

export const normalizeLibraryId = id => ['squish-1','squish-2','fidget-0'].includes(id) ? 'squish-0' : id;
const gameKey = id => id.startsWith('game:') ? id : 'game:' + id;

function read(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function favoriteIds() {
  return new Set([...read(MATERIAL).map(normalizeLibraryId), ...read(GAME).map(gameKey)]);
}

export function setFavorite(id, wanted) {
  id = normalizeLibraryId(id);
  const material = new Set(read(MATERIAL).map(normalizeLibraryId));
  try {
    if (id.startsWith('game:')) {
      const game = new Set(read(GAME).map(value => gameKey(value).slice(5)));
      const value = id.slice(5);
      if (wanted) game.add(value);
      else game.delete(value);
      localStorage.setItem(GAME, JSON.stringify([...game]));
      // Older builds could also store a namespaced game in the material list.
      if (!wanted && material.delete(id)) {
        localStorage.setItem(MATERIAL, JSON.stringify([...material]));
      }
    } else {
      if (wanted) material.add(id);
      else material.delete(id);
      localStorage.setItem(MATERIAL, JSON.stringify([...material]));
    }
  } catch {
    return false;
  }
  window.dispatchEvent(new CustomEvent(EVENT));
  return true;
}

export function toggleStoredFavorite(id) {
  return setFavorite(id, !favoriteIds().has(normalizeLibraryId(id)));
}

export function subscribeFavorites(fn) {
  const refresh = () => fn(favoriteIds());
  const onStorage = ({key}) => {
    if (key === MATERIAL || key === GAME || key === null) refresh();
  };
  window.addEventListener(EVENT, refresh);
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', refresh);
  return () => {
    window.removeEventListener(EVENT, refresh);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', refresh);
  };
}
