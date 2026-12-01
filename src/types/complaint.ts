import { Complaint as AppComplaint, ComplaintCategory, ComplaintStatus as AppComplaintStatus } from './gramconnect';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Resolved';

export interface Complaint {
  id: string;
  complaintId: string;
  userId: string;
  name: string;
  mobile?: string;
  ward?: string;
  areaName?: string;
  crossName?: string;
  category: string;
  location: string;
  description: string;
  status: ComplaintStatus;
  adminRemark: string;
  createdAt: unknown;
  updatedAt?: unknown;
}

const APP_TO_FIRESTORE_STATUS: Record<AppComplaintStatus, ComplaintStatus> = {
  pending: 'Submitted',
  under_review: 'Under Review',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

const FIRESTORE_TO_APP_STATUS: Record<ComplaintStatus, AppComplaintStatus> = {
  Submitted: 'pending',
  'Under Review': 'under_review',
  'In Progress': 'in_progress',
  Resolved: 'resolved',
};

export function toFirestoreStatus(status: AppComplaintStatus): ComplaintStatus {
  return APP_TO_FIRESTORE_STATUS[status] ?? 'Submitted';
}

export function fromFirestoreStatus(status: string): AppComplaintStatus {
  if (status in FIRESTORE_TO_APP_STATUS) {
    return FIRESTORE_TO_APP_STATUS[status as ComplaintStatus];
  }
  const normalized = status.trim().toLowerCase();
  if (normalized === 'under_review' || normalized === 'under review') return 'under_review';
  if (normalized === 'in_progress' || normalized === 'in progress') return 'in_progress';
  if (normalized === 'resolved') return 'resolved';
  return 'pending';
}

const VALID_CATEGORIES = new Set<ComplaintCategory>([
  'road',
  'water',
  'drainage',
  'streetlight',
  'sanitation',
  'other',
]);

function normalizeCategory(raw: string): ComplaintCategory {
  const lower = raw.trim().toLowerCase();
  if (VALID_CATEGORIES.has(lower as ComplaintCategory)) {
    return lower as ComplaintCategory;
  }
  if (lower.includes('road')) return 'road';
  if (lower.includes('water')) return 'water';
  if (lower.includes('drain')) return 'drainage';
  if (lower.includes('light')) return 'streetlight';
  if (lower.includes('garbage') || lower.includes('sanit')) return 'sanitation';
  return 'other';
}

function formatTimestampToIso(value: unknown): string {
  if (typeof value === 'string' && value.trim()) {
    return value.slice(0, 10);
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export function mapFirestoreComplaintToApp(doc: Complaint): AppComplaint {
  const areaName = doc.areaName?.trim() || undefined;
  const crossName = doc.crossName?.trim() || undefined;
  const combinedLocation =
    doc.location?.trim() || [areaName, crossName].filter(Boolean).join(', ');

  return {
    id: doc.complaintId || doc.id,
    citizenName: doc.name,
    citizenEmail: doc.userId?.includes('@') ? doc.userId : undefined,
    mobile: doc.mobile ?? '',
    ward: areaName || doc.ward?.trim() || '',
    areaName,
    crossName,
    category: normalizeCategory(doc.category),
    location: combinedLocation,
    description: doc.description,
    status: fromFirestoreStatus(doc.status),
    submittedAt: formatTimestampToIso(doc.createdAt),
    updatedAt: formatTimestampToIso(doc.updatedAt ?? doc.createdAt),
    adminRemark:
      doc.adminRemark || 'Logged at Gram Panchayat digital desk. Pending field verification.',
  };
}
