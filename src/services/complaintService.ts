import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase';
import {
  Complaint as FirestoreComplaint,
  ComplaintStatus as FirestoreComplaintStatus,
  mapFirestoreComplaintToApp,
  toFirestoreStatus,
} from '../types/complaint';
import {
  Complaint as AppComplaint,
  ComplaintCategory,
  ComplaintStatus as AppComplaintStatus,
} from '../types/gramconnect';
import { generateUniqueComplaintId } from '../utils/complaintId';

import { composeComplaintLocation } from '../utils/complaintLocation';

const COMPLAINTS_COLLECTION = 'complaints';

export interface CreateComplaintInput {
  userId: string;
  name: string;
  mobile: string;
  areaName: string;
  crossName: string;
  ward?: string;
  category: ComplaintCategory;
  location?: string;
  description: string;
  existingComplaints?: AppComplaint[];
}

export type FirestoreWriteResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function mapCategoryLabelToKey(raw: string): ComplaintCategory {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('road')) return 'road';
  if (lower.includes('water')) return 'water';
  if (lower.includes('light')) return 'streetlight';
  if (lower.includes('garbage') || lower.includes('sanit')) return 'sanitation';
  if (lower.includes('drain')) return 'drainage';
  return 'other';
}

/**
 * Generates a unique Complaint ID (e.g. GC-2026-00125) and writes directly to
 * `/complaints/{docId}` matching the strict Firestore rules:
 * - request.auth != null
 * - request.resource.data.userId == request.auth.uid
 * - request.resource.data.status == "Submitted"
 * - request.resource.data.adminRemark == ""
 */
export async function submitComplaintToFirestore(
  input: CreateComplaintInput,
): Promise<FirestoreWriteResult<AppComplaint>> {
  if (!isFirebaseConfigured || !db || !auth) {
    return { ok: false, error: 'Firebase Firestore is not configured.' };
  }

  const firebaseUser = auth.currentUser;
  if (!firebaseUser) {
    return {
      ok: false,
      error: 'Firebase Authentication session is required to write to Firestore.',
    };
  }

  const trimmedArea = input.areaName.trim();
  const trimmedCross = input.crossName.trim();
  if (!trimmedArea || !trimmedCross) {
    return {
      ok: false,
      error: 'Please enter both Area / Locality Name and Cross / Street Name.',
    };
  }

  const combinedLocation =
    input.location?.trim() || composeComplaintLocation(trimmedArea, trimmedCross);

  try {
    const complaintId = generateUniqueComplaintId(input.existingComplaints ?? []);
    const complaintsCol = collection(db, COMPLAINTS_COLLECTION);

    await addDoc(complaintsCol, {
      complaintId,
      userId: firebaseUser.uid,
      name: input.name,
      mobile: input.mobile,
      areaName: trimmedArea,
      crossName: trimmedCross,
      ward: trimmedArea,
      category: input.category,
      location: combinedLocation,
      description: input.description,
      status: 'Submitted' as FirestoreComplaintStatus,
      adminRemark: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const today = new Date().toISOString().slice(0, 10);
    const appComplaint: AppComplaint = {
      id: complaintId,
      citizenName: input.name,
      citizenEmail: firebaseUser.email ?? (input.userId.includes('@') ? input.userId : undefined),
      mobile: input.mobile,
      ward: trimmedArea,
      areaName: trimmedArea,
      crossName: trimmedCross,
      category: input.category,
      location: combinedLocation,
      description: input.description,
      status: 'pending',
      submittedAt: today,
      updatedAt: today,
      adminRemark: '',
    };

    return { ok: true, data: appComplaint };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save complaint to Firestore.';
    return { ok: false, error: message };
  }
}

/**
 * Subscribes to the signed-in Firebase user's own complaints so the query satisfies:
 *   allow read: if request.auth != null && resource.data.userId == request.auth.uid;
 * Sorts newest-first client-side to avoid requiring a custom composite index.
 */
export function subscribeComplaintsFromFirestore(
  onData: (complaints: AppComplaint[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe | null {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return null;

  const uid = auth.currentUser.uid;
  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('userId', '==', uid),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppComplaint[] = snapshot.docs
        .map((snap) => {
          const raw = snap.data() as Omit<FirestoreComplaint, 'id'>;
          return mapFirestoreComplaintToApp({
            id: snap.id,
            ...raw,
          });
        })
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onData(items);
    },
    (error) => {
      onError?.(error);
    },
  );
}

/**
 * Looks up a complaint belonging to the signed-in Firebase user by Complaint ID.
 */
export async function findComplaintByIdInFirestore(
  complaintId: string,
): Promise<AppComplaint | null> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return null;

  const normalized = complaintId.trim().toUpperCase();
  if (!normalized) return null;

  try {
    const q = query(
      collection(db, COMPLAINTS_COLLECTION),
      where('userId', '==', auth.currentUser.uid),
      where('complaintId', '==', normalized),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const first = snap.docs[0];
    const raw = first.data() as Omit<FirestoreComplaint, 'id'>;
    return mapFirestoreComplaintToApp({ id: first.id, ...raw });
  } catch {
    return null;
  }
}

/**
 * Updates ONLY status, adminRemark, and updatedAt in Firestore (when rules permit admin updates).
 * Never mutates complaintId.
 */
export async function updateComplaintInFirestore(
  complaintId: string,
  status: AppComplaintStatus,
  adminRemark: string,
): Promise<FirestoreWriteResult<void>> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    return { ok: false, error: 'Firebase Firestore is not authenticated.' };
  }

  try {
    const q = query(
      collection(db, COMPLAINTS_COLLECTION),
      where('complaintId', '==', complaintId),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { ok: false, error: `Complaint ${complaintId} was not found in Firestore.` };
    }

    await updateDoc(snap.docs[0].ref, {
      status: toFirestoreStatus(status),
      adminRemark,
      updatedAt: serverTimestamp(),
    });

    return { ok: true, data: undefined };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to update complaint status in Firestore.';
    return { ok: false, error: message };
  }
}

export interface SimpleComplaintInput {
  name: string;
  userId?: string;
  mobile?: string;
  areaName: string;
  crossName: string;
  category: string;
  location?: string;
  description: string;
}

/**
 * Convenience submission API used by ComplaintForm.tsx.
 * Writes directly to Firestore when a Firebase Auth session is active (strictly matching
 * the rules: userId == auth.uid, status == "Submitted", adminRemark == ""), and falls back
 * to verified localStorage persistence when testing without Firebase Auth.
 */
export async function submitComplaint(input: SimpleComplaintInput): Promise<string> {
  const trimmedName = input.name.trim() || 'Villager';
  const trimmedArea = input.areaName.trim();
  const trimmedCross = input.crossName.trim();
  const trimmedDescription = input.description.trim();

  if (!trimmedArea) {
    throw new Error('Please enter your Area / Locality Name.');
  }
  if (!trimmedCross) {
    throw new Error('Please enter your Cross / Street Name.');
  }
  if (!trimmedDescription) {
    throw new Error('Please describe the village problem before submitting.');
  }

  const normalizedCategory = mapCategoryLabelToKey(input.category);
  const combinedLocation =
    input.location?.trim() || composeComplaintLocation(trimmedArea, trimmedCross);
  const mobile = input.mobile?.trim() || '';
  const userId = input.userId?.trim() || trimmedName;

  const { INITIAL_COMPLAINTS, STORAGE_KEYS, loadFromStorage, trySaveToStorage } = await import(
    '../data/initialData'
  );
  const existing = loadFromStorage<AppComplaint[]>(STORAGE_KEYS.complaints, INITIAL_COMPLAINTS);

  if (isFirebaseConfigured && auth?.currentUser) {
    const remote = await submitComplaintToFirestore({
      userId,
      name: trimmedName,
      mobile,
      areaName: trimmedArea,
      crossName: trimmedCross,
      ward: trimmedArea,
      category: normalizedCategory,
      location: combinedLocation,
      description: trimmedDescription,
      existingComplaints: existing,
    });

    if (remote.ok) {
      const nextComplaints = [remote.data, ...existing];
      trySaveToStorage(STORAGE_KEYS.complaints, nextComplaints);
      trySaveToStorage('gramconnectComplaints', nextComplaints);
      return remote.data.id;
    }
  }

  const generatedId = generateUniqueComplaintId(existing);
  const today = new Date().toISOString().slice(0, 10);

  const created: AppComplaint = {
    id: generatedId,
    citizenName: trimmedName,
    citizenEmail: userId.includes('@') ? userId : undefined,
    mobile,
    ward: trimmedArea,
    areaName: trimmedArea,
    crossName: trimmedCross,
    category: normalizedCategory,
    location: combinedLocation,
    description: trimmedDescription,
    status: 'pending',
    submittedAt: today,
    updatedAt: today,
    adminRemark: '',
  };

  const nextComplaints = [created, ...existing];
  const saved = trySaveToStorage(STORAGE_KEYS.complaints, nextComplaints);
  if (!saved.ok) {
    throw new Error(saved.error);
  }
  trySaveToStorage('gramconnectComplaints', nextComplaints);

  return created.id;
}
