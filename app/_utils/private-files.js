import { getBytes, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '@/config/firebaseConfig';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const limits = { 'chat-files': 8 * 1024 * 1024, 'contract-files': 12 * 1024 * 1024 };
const segment = /^[a-zA-Z0-9_-]{1,128}$/;
const fileId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function validPrivateFile(path, scope, room, owner) {
  if (typeof path !== 'string' || !Object.hasOwn(limits, scope) || !segment.test(room ?? '')) return false;
  const parts = path.split('/');
  return parts.length === 4 && parts[0] === scope && parts[1] === room
    && segment.test(parts[2]) && (!owner || parts[2] === owner) && fileId.test(parts[3]);
}

function sniffImageType(data) {
  const bytes = new Uint8Array(data);
  const equalAt = (start, signature) => signature.every((byte, i) => bytes[start + i] === byte);
  if (equalAt(0, [137,80,78,71,13,10,26,10])) return 'image/png';
  if (equalAt(0, [255,216,255])) return 'image/jpeg';
  if (equalAt(0, [71,73,70,56]) && [55,57].includes(bytes[4]) && bytes[5] === 97) return 'image/gif';
  if (equalAt(0, [82,73,70,70]) && equalAt(8,[87,69,66,80])) return 'image/webp';
  return null;
}

export async function downloadPrivateFile(path, scope, room) {
  if (!validPrivateFile(path, scope, room)) throw new Error('File path is unavailable');
  const data = await getBytes(ref(storage, path), limits[scope] + 1);
  if (data.byteLength > limits[scope]) throw new Error('Image exceeds the maximum size');
  const type = sniffImageType(data);
  if (!type) throw new Error('Unsupported file content');
  return new Blob([data], { type });
}

export async function uploadPrivateImage({ file, scope, room, uid, progress }) {
  if (!Object.hasOwn(limits, scope) || !segment.test(room ?? '') || !segment.test(uid ?? '')) {
    throw new Error('Select a verified shipment conversation first.');
  }
  if (!file || !imageTypes.includes(file.type) || file.size <= 0 || file.size > limits[scope]) {
    throw new Error(`Choose a JPEG, PNG, WebP or GIF up to ${limits[scope] / 1024 / 1024} MB.`);
  }
  const path = `${scope}/${room}/${uid}/${crypto.randomUUID()}`;
  const task = uploadBytesResumable(ref(storage, path), file, {
    contentType: file.type,
    cacheControl: 'private, no-store',
  });
  const unsubscribe = task.on('state_changed', snapshot => {
    if (snapshot.totalBytes) progress?.(snapshot.bytesTransferred / snapshot.totalBytes * 100);
  });
  try {
    await task;
    return path;
  } finally {
    unsubscribe();
  }
}
