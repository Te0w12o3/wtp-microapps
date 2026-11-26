import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type MicroAppType = 'appointments' | 'quotes' | 'deposits';

export interface MicroAppItem {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  type: MicroAppType;
  status: 'draft' | 'active' | 'paused';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function createMicroApp(input: {
  ownerId: string;
  name: string;
  slug: string;
  type: MicroAppType;
}): Promise<MicroAppItem> {
  const cleanName = input.name.trim().slice(0, 80);
  const cleanSlug = sanitizeSlug(input.slug);

  if (cleanName.length < 2) {
    throw new Error('El nombre del negocio debe tener al menos 2 caracteres.');
  }
  if (cleanSlug.length < 3) {
    throw new Error('El enlace personalizado debe tener al menos 3 caracteres válidos (letras, números o guiones).');
  }

  const ref = await addDoc(collection(db, 'microapps'), {
    ownerId: input.ownerId,
    name: cleanName,
    slug: cleanSlug,
    type: input.type,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: ref.id,
    ownerId: input.ownerId,
    name: cleanName,
    slug: cleanSlug,
    type: input.type,
    status: 'active',
  };
}

export async function getUserMicroApps(ownerId: string): Promise<MicroAppItem[]> {
  const q = query(collection(db, 'microapps'), where('ownerId', '==', ownerId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<MicroAppItem, 'id'>) }))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}
