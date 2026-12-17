import { DriveFolderInfo } from '../types';

const STORAGE_KEY = 'dom_digitalizador_drive_folder_v2';
const TWO_HOURS_MS = 2 * 60 * 60 * 1000; // 2 hours in milliseconds

interface StoredData {
  folder: DriveFolderInfo;
  timestamp: number;
}

/**
 * Saves selected Google Drive folder with current timestamp (valid for 2 hours)
 */
export function saveStoredFolder(folder: DriveFolderInfo): void {
  try {
    const data: StoredData = {
      folder,
      timestamp: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('No se pudo guardar la carpeta en localStorage:', err);
  }
}

/**
 * Retrieves the stored folder if it is within the 2-hour window.
 * Returns null if expired or not set.
 */
export function getStoredFolder(): DriveFolderInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data: StoredData = JSON.parse(raw);
    if (
      !data ||
      typeof data.timestamp !== 'number' ||
      !data.folder ||
      typeof data.folder.id !== 'string' ||
      typeof data.folder.name !== 'string'
    ) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    const elapsed = Date.now() - data.timestamp;

    if (elapsed > TWO_HOURS_MS) {
      // Expired after 2 hours
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return data.folder;
  } catch (err) {
    console.warn('Error leyendo carpeta almacenada:', err);
    return null;
  }
}

/**
 * Returns the remaining minutes for the 2-hour persistence window.
 */
export function getFolderRemainingMinutes(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const data: StoredData = JSON.parse(raw);
    const elapsed = Date.now() - data.timestamp;
    const remaining = TWO_HOURS_MS - elapsed;
    return remaining > 0 ? Math.ceil(remaining / (60 * 1000)) : 0;
  } catch {
    return 0;
  }
}

/**
 * Clears the stored folder when user explicitly resets it
 */
export function clearStoredFolder(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('Error borrando carpeta almacenada:', err);
  }
}
