/* ============================================================
   LegalLens Shared Types
   Mirrors backend constants.ts and model shapes
   ============================================================ */

// ── User / Auth ──────────────────────────────────────────────
export type UserRole = 'super_admin' | 'org_admin' | 'lawyer';
export type BarIdStatus = 'pending' | 'verified' | 'rejected';

export interface User {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: UserRole;
  barIdStatus: BarIdStatus;
  barId?: string;
  organizationId?: string;
  orgId?: string;
  firmId?: string;
  organizationName?: string;
  isIndependent?: boolean;
  allocatedStorageBytes?: number;
  usedStorageBytes?: number;
  monthlyForensicLimit?: number;
  currentMonthForensicRuns?: number;
  createdAt?: string;
}

// ── Auth API Payloads ────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterIndependentPayload {
  name: string;
  email: string;
  password: string;
  barId: string;
}

export interface RegisterOrgAdminPayload {
  name: string;
  email: string;
  password: string;
  barId: string;
  organizationName: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
  confirmPassword: string;
}

// ── Cases ────────────────────────────────────────────────────
export type CaseStatus = 'Open' | 'Closed';
export type MatterType =
  | 'Litigation'
  | 'Insurance Claim'
  | 'Criminal Defense'
  | 'IP Dispute'
  | 'Other';

export interface Case {
  id: string;
  caseNumber: string;
  title: string;
  clientName: string;
  opposingParty?: string;
  matterType: MatterType;
  description?: string;
  status: CaseStatus;
  fileCount: number;
  lastActivityAt?: string;
  lawyerId: string;
  organizationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCasePayload {
  title: string;
  clientName: string;
  opposingParty?: string;
  matterType: MatterType;
  description?: string;
}

export interface UpdateCasePayload extends Partial<CreateCasePayload> {
  status?: CaseStatus;
}

export interface CaseFilters {
  status?: CaseStatus;
  matterType?: MatterType;
  page?: number;
  limit?: number;
  sort?: string;
}

// ── Files / Evidence ─────────────────────────────────────────
export type FileProcessingStatus = 'Pending' | 'Processing' | 'Completed' | 'Failed' | 'N/A';
export type FileCategory = 'image' | 'document' | 'video' | 'audio';

export interface EvidenceFile {
  id: string;
  fileId?: string;
  caseId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  fileCategory: FileCategory;
  size: number;
  sizeBytes?: number;
  sha256Hash: string;
  processingStatus: FileProcessingStatus;
  uploadedBy: string;
  createdAt: string;
  uploadedAt?: string;
  deletedAt?: string;
}

// ── Forensics ────────────────────────────────────────────────
export type AuthenticityLabel = 'Authentic' | 'Suspicious' | 'Highly Manipulated';

export interface ModuleResult {
  status: 'success' | 'not_applicable' | 'failed';
  subScore: number | null;
  explanation: string;
  heatmapBase64?: string | null;
    details?: {
    sourceName?: string;
    findings?: string[];
    inconclusive?: boolean;
    /** One-line verdict, e.g. "Strong signs of manipulation." */
    summary?: string;
    /** What the technique checks. */
    description?: string;
    /** Suspicious indicators (metadata module). */
    flags?: string[];
    /** Extracted fields; only the metadata (exif) module sends these. */
    data?: Record<string, unknown>;
  };
}

export interface ForensicResult {
  resultId: string;
  fileId: string;
  caseId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  fusionScore: number | null;
  authenticityLabel: AuthenticityLabel | null;
  modules: {
    exif: ModuleResult;
    ela: ModuleResult;
    copyMove: ModuleResult;
    noise: ModuleResult;
    splicing?: ModuleResult;
    lighting: ModuleResult;
    deepfake: ModuleResult;
    lightingShadow?: ModuleResult;
  };
  errorMessage?: string;
  analyzedAt?: string;
}

export interface ReverseSearchResult {
  status: 'completed' | 'no_matches_found' | 'failed';
  matchesCount: number;
  message?: string;
  results: Array<{
    title: string;
    sourceUrl: string;
    similarityScore?: number;
    snippet?: string;
  }>;
}

export interface AppNotification {
  notificationId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
  caseId?: string;
}

export interface AuditEntry {
  logId: string;
  action: string;
  userEmail?: string;
  timestamp: string;
  details?: Record<string, unknown>;
}

export interface Organization {
  orgId: string;
  name: string;
  adminEmail: string;
  status: 'active' | 'suspended' | 'deactivated';
  maxUsers: number;
  userCount: number;
  allocatedStorageBytes: number;
  usedStorageBytes: number;
  remainingStorageBytes: number;
  monthlyForensicLimit: number;
  currentMonthForensicRuns: number;
}

export interface StorageTenant {
  orgId?: string;
  userId?: string;
  name: string;
  email?: string;
  allocatedStorageBytes: number;
  usedStorageBytes: number;
  remainingStorageBytes: number;
}

export interface StorageOverview {
  totalAllocatedStorageBytes: number;
  totalUsedStorageBytes: number;
  remainingStorageBytes: number;
  organizationsCount: number;
  independentUsersCount: number;
  organizations: StorageTenant[];
  independentUsers: StorageTenant[];
}

export interface CaseReport {
  reportId: string;
  caseId: string;
  title: string;
  createdAt: string;
}

// ── Pagination ───────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[];
  items?: T[];
  cases?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── API Response Envelope ─────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface ApiError {
  success: false;
  code: string;
  message: string;
}
