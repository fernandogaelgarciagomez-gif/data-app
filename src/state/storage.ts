// localStorage puede fallar (modo privado, datos bloqueados). Nada de la app debe romperse por eso.

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento: el ajuste dura solo esta sesión.
  }
}

/** Las claves guardadas que empiezan así. */
export function storedKeys(prefix: string): string[] {
  try {
    return Object.keys(window.localStorage).filter((key) => key.startsWith(prefix));
  } catch {
    return [];
  }
}

export const safeStorage = {
  getItem: readStored,
  setItem: writeStored,
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Igual que arriba.
    }
  },
};
