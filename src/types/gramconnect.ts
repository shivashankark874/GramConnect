export type Language = 'en' | 'kn' | 'hi';

export type UserRole = 'villager' | 'officer' | 'admin';

export type ComplaintStatus = 'pending' | 'under_review' | 'in_progress' | 'resolved';

export type ComplaintCategory =
  | 'road'
  | 'water'
  | 'drainage'
  | 'streetlight'
  | 'sanitation'
  | 'other';

export type AnnouncementCategory =
  | 'cleanliness'
  | 'water'
  | 'scheme'
  | 'gram_sabha'
  | 'general';

export type AppRoute =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'submit-complaint'
  | 'track-complaint'
  | 'clean-earn'
  | 'schemes'
  | 'announcements'
  | 'facilities'
  | 'development'
  | 'profile'
  | 'admin'
  | 'admin-management'
  | 'voice-assistant';

export type ThemeMode = 'dark' | 'light';

export interface LocalizedText {
  en: string;
  kn: string;
  hi: string;
}

export interface UserAccount {
  id: string;
  firebaseUid?: string;
  name: string;
  mobile: string;
  email: string;
  password: string;
  ward: string;
  role: UserRole;
  createdAt: string;
  emailVerified?: boolean;
  pendingEmail?: string;
  permissions?: string[];
  isActive?: boolean;
  accessRevoked?: boolean;
  isDeveloper?: boolean;
  isSuperAdmin?: boolean;
}

export type AdminAuditAction =
  | 'ADMIN_CREATED'
  | 'ADMIN_EMAIL_UPDATE_REQUESTED'
  | 'ADMIN_EMAIL_UPDATED'
  | 'ADMIN_EMAIL_VERIFIED'
  | 'ADMIN_PASSWORD_CHANGED'
  | 'ADMIN_PASSWORD_RESET_SENT'
  | 'ADMIN_ACTIVATED'
  | 'ADMIN_DEACTIVATED'
  | 'ADMIN_ACCESS_REVOKED';

export interface AdminAuditLogEntry {
  id: string;
  action: AdminAuditAction;
  actorId: string;
  actorEmail: string;
  actorRole: 'super_admin' | 'admin';
  targetAdminId: string;
  targetEmail: string;
  summary: string;
  timestamp: string;
  source: 'firebase' | 'local';
}

export interface Complaint {
  id: string;
  citizenName: string;
  citizenEmail?: string;
  mobile: string;
  ward: string;
  areaName?: string;
  crossName?: string;
  category: ComplaintCategory;
  location: string;
  description: string;
  status: ComplaintStatus;
  submittedAt: string;
  updatedAt: string;
  adminRemark: string;
}

export type ComplaintSubmissionResult =
  | { ok: true; complaint: Complaint }
  | { ok: false; error: string };

export interface Announcement {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  category: AnnouncementCategory;
  wardScope: string;
  publishedAt: string;
  publishedBy: string;
  urgent?: boolean;
}

export interface GovernmentScheme {
  id: string;
  name: LocalizedText;
  department: LocalizedText;
  benefit: LocalizedText;
  eligibility: LocalizedText;
  documents: string[];
  category: 'water' | 'housing' | 'employment' | 'agriculture' | 'welfare';
}

export interface PublicFacility {
  id: string;
  name: LocalizedText;
  category: 'education' | 'healthcare' | 'civic' | 'essential';
  ward: string;
  hours: string;
  contact: string;
  landmark: LocalizedText;
}

export interface DevelopmentProject {
  id: string;
  title: LocalizedText;
  ward: string;
  budgetLakhs: number;
  progress: number;
  phase: LocalizedText;
  targetDate: string;
  artworkKey: 'water' | 'solar' | 'school' | 'road';
}
