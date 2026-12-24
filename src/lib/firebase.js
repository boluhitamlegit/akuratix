import { initializeApp } from 'firebase/app';
import { getDatabase, ref, update, push, set, remove } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCe7i-vmQARRPcv9ODMv6uT9AreF6j1qf4",
  authDomain: "devweb1-2c700.firebaseapp.com",
  databaseURL: "https://devweb1-2c700-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "devweb1-2c700",
  storageBucket: "devweb1-2c700.firebasestorage.app",
  messagingSenderId: "721896329238",
  appId: "1:721896329238:web:e1b9dc9e10d390b164a537"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

export const DEFAULT_DEVICE_ID = 'scale_01';

let lastGeneratedId = 0;
export function nextSafeCommandId(currentRemoteId = 0) {
  const epochSec = Math.floor(Date.now() / 1000);
  const candidate = Math.max(epochSec, (Number(currentRemoteId) || 0) + 1, lastGeneratedId + 1);
  lastGeneratedId = candidate;
  return candidate;
}

export async function sendScaleCommand(deviceId, action, { value = 0, text = '', currentCmdId = 0 } = {}) {
  const id = nextSafeCommandId(currentCmdId);
  const cmdRef = ref(db, `devices/${deviceId}/command`);
  await update(cmdRef, {
    id,
    action,
    value: Number(value) || 0,
    text: String(text || ''),
    status: 'PENDING',
  });
  return id;
}

export async function registerDeviceEntry(deviceId, name = '') {
  const cleanId = String(deviceId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId || cleanId.startsWith('_')) return null;
  await update(ref(db, `devices/_shared/devices/${cleanId}`), {
    id: cleanId,
    name: String(name || cleanId).trim().slice(0, 32),
  });
  return cleanId;
}

export async function removeDeviceEntry(deviceId) {
  if (!deviceId || deviceId === DEFAULT_DEVICE_ID) return;
  await remove(ref(db, `devices/_shared/devices/${deviceId}`));
}

export async function savePresetItem(preset, existingId = null) {
  const payload = {
    code: String(preset.code || 'P1').toUpperCase().slice(0, 6),
    name: String(preset.name || 'Target Baru').trim().slice(0, 32),
    target: Math.max(10, Math.min(9990, Math.round(Number(preset.target) || 500))),
    pinned: Boolean(preset.pinned),
  };

  if (existingId) {
    await set(ref(db, `devices/_shared/presets/${existingId}`), payload);
    return existingId;
  }

  const newRef = push(ref(db, 'devices/_shared/presets'));
  await set(newRef, payload);
  return newRef.key;
}

export async function togglePresetPin(presetId, nextPinned) {
  await update(ref(db, `devices/_shared/presets/${presetId}`), {
    pinned: Boolean(nextPinned),
  });
}

export async function deletePresetItem(presetId) {
  await remove(ref(db, `devices/_shared/presets/${presetId}`));
}

export async function deleteHistoryItem(deviceId, historyId) {
  await remove(ref(db, `devices/${deviceId}/history/${historyId}`));
}

export async function clearAllHistory(deviceId) {
  await remove(ref(db, `devices/${deviceId}/history`));
}
export async function deleteHistoryBatch(items = []) {
  if (!items.length) return;
  const byDevice = {};
  items.forEach(({ deviceId, id }) => {
    if (!deviceId || !id) return;
    if (!byDevice[deviceId]) byDevice[deviceId] = {};
    byDevice[deviceId][id] = null;
  });
  await Promise.all(
    Object.entries(byDevice).map(([devId, updates]) =>
      update(ref(db, `devices/${devId}/history`), updates)
    )
  );
}