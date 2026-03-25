// DiplomaSecure Pro Enterprise - Types

// Enums matching Prisma schema
export type TenantType = 'MAIN' | 'UNIVERSITY' | 'FACULTY' | 'DEPARTMENT' | 'INSTITUTION';
export type TenantStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type LegalStatus = 'PUBLIC' | 'PRIVATE_IPES';
export type UserRole = 'SUPER_ADMIN' | 'SYSTEM_OWNER' | 'RECTOR' | 'DIRECTOR' | 'INSTITUTION_ADMIN' | 'USER_MANAGER' | 'OFFICIAL_SIGNATORY' | 'VIEWER';
export type DiplomaStatus = 'DRAFT' | 'PENDING' | 'SIGNED' | 'PUBLISHED' | 'REVOKED';

// User types
export interface User {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  lastLoginAt?: string;
  loginCount: number;
  createdAt: string;
  updatedAt: string;
  tenant?: Tenant;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
  tenant?: Tenant;
  isActive: boolean;
}

// Tenant types
export interface Tenant {
  id: string;
  parentId?: string;
  name: string;
  slug: string;
  type: TenantType;
  description?: string;
  logoUrl?: string;
  contactEmail: string;
  contactPhone?: string;
  legalStatus: LegalStatus;
  registrationNumber?: string;
  address?: string;
  city?: string;
  country: string;
  securityConfig?: Record<string, unknown>;
  maxUsers: number;
  maxDiplomas: number;
  storageQuotaMb: number;
  status: TenantStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  parent?: Tenant;
  children?: Tenant[];
  _count?: {
    users: number;
    diplomas: number;
  };
}

export interface TenantStats {
  tenantId: string;
  totalUsers: number;
  maxUsers: number;
  usersPercentage: number;
  totalDiplomas: number;
  maxDiplomas: number;
  diplomasPercentage: number;
  storageUsedMb: number;
  storageQuotaMb: number;
  storagePercentage: number;
}

// Diploma types
export interface Diploma {
  id: string;
  tenantId: string;
  // Informations étudiant
  studentMatricule: string;
  studentName: string;
  studentFirstName?: string;
  studentLastName?: string;
  gender?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  // Notes et résultats
  // Cycle Licence
  noteL1?: number;
  noteL2?: number;
  noteL3?: number;
  // Cycle Master
  noteM1?: number;
  noteM2?: number;
  // Cycle Doctorat
  noteD1?: number;
  noteD2?: number;
  noteD3?: number;
  // Résultats
  average?: number;
  entryMention?: string;
  entryYear?: number;
  // Informations du diplôme
  degreeType: string;
  degreeTypeOther?: string;
  fieldOfStudy: string;
  specialization?: string;
  option?: string;
  establishment?: string;
  establishmentOther?: string;
  graduationDate?: string;
  session?: string;
  mention?: string;
  gpa?: number;
  credits?: number;
  observations?: string;
  // Scellement cryptographique
  sealHash?: string;
  sealAlgorithm?: string;
  sealedAt?: string;
  sealedBy?: string;
  qrCodeData?: string;
  verificationUrl?: string;
  verificationCode?: string;
  status: DiplomaStatus;
  
  // Signatures
  requiredSignatures: number;
  signatureCount: number;
  allSigned: boolean;
  signatures?: DiplomaSignature[];
  
  // Contexte académique
  academicYearId?: string;
  classLevelId?: string;
  academicYear?: AcademicYear;
  classLevel?: ClassLevel;

  additionalData?: Record<string, unknown>;
  notes?: string;
  pdfPath?: string;
  pdfGeneratedAt?: string;
  createdAt: string;
  updatedAt: string;
  tenant?: Tenant;
  sealer?: User;
}

// Signatory types - Un signataire est un utilisateur avec un profil de signature
// Un même utilisateur peut avoir plusieurs profils de signataire
export interface Signatory {
  id: string;
  userId?: string;        // Lien avec un utilisateur (optionnel pour compatibilité)
  title: string;          // Titre: Ex: "Recteur", "Directeur", "Doyen"
  signatureImage?: string;
  stampImage?: string;
  sealImage?: string;
  position?: string;
  order: number;
  isActive: boolean;
  canSignBatch: boolean;
  requirePassword: boolean;
  signedCount: number;
  createdAt: string;
  updatedAt: string;
  user?: User;            // L'utilisateur associé
  _count?: {
    signatures: number;
  };
}

// Diploma Signature types
export interface DiplomaSignature {
  id: string;
  diplomaId: string;
  signatoryId: string;
  signedAt: string;
  signatureData?: string;
  stampData?: string;
  ipAddress?: string;
  userAgent?: string;
  notes?: string;
  isValid: boolean;
  signatory?: Signatory;
  diploma?: Diploma;
}

// Audit Log types
export interface AuditLog {
  id: string;
  tenantId: string;
  userId?: string;
  diplomaId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  errorMessage?: string;
  createdAt: string;
  user?: User;
  diploma?: Diploma;
}

// Dashboard stats
export interface DashboardStats {
  tenant: {
    id: string;
    name: string;
    type: TenantType;
    status: TenantStatus;
  };
  users: {
    total: number;
    max: number;
    percentage: number;
    byRole: Record<string, number>;
  };
  diplomas: {
    total: number;
    max: number;
    percentage: number;
    sealed: number;
    byStatus: Record<string, number>;
    byDegree: Record<string, number>;
  };
  verifications: {
    total: number;
  };
  storage: {
    usedMb: number;
    maxMb: number;
    percentage: number;
  };
  children?: { id: string; name: string }[];
}

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Form types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface TenantFormData {
  name: string;
  slug: string;
  type: TenantType;
  description?: string;
  logoUrl?: string;
  contactEmail: string;
  contactPhone?: string;
  legalStatus: LegalStatus;
  registrationNumber?: string;
  parentId?: string;
  maxUsers: number;
  maxDiplomas: number;
  storageQuotaMb: number;
  address?: string;
  city?: string;
  country?: string;
}

export interface DiplomaFormData {
  studentMatricule: string;
  studentName: string;
  studentFirstName?: string;
  studentLastName?: string;
  gender?: string;
  dateOfBirth?: string;
  placeOfBirth?: string;
  nationality?: string;
  // Notes et résultats
  // Cycle Licence
  noteL1?: number;
  noteL2?: number;
  noteL3?: number;
  // Cycle Master
  noteM1?: number;
  noteM2?: number;
  // Cycle Doctorat
  noteD1?: number;
  noteD2?: number;
  noteD3?: number;
  // Résultats
  average?: number;
  entryMention?: string;
  entryYear?: number;
  // Informations du diplôme
  degreeType: string;
  degreeTypeOther?: string;
  fieldOfStudy: string;
  specialization?: string;
  option?: string;
  establishment?: string;
  establishmentOther?: string;
  graduationDate?: string;
  session?: string;
  mention?: string;
  gpa?: number;
  credits?: number;
  observations?: string;
  tenantId?: string;
  additionalData?: Record<string, unknown>;
  notes?: string;
  // Signatures
  requiredSignatures?: number;
  selectedSignatoryIds?: string[]; // IDs des signataires sélectionnés
}

// Role labels
export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Administrateur',
  SYSTEM_OWNER: 'Propriétaire Système',
  RECTOR: 'Recteur',
  DIRECTOR: 'Directeur',
  INSTITUTION_ADMIN: 'Admin Institution',
  USER_MANAGER: 'Gestionnaire Utilisateurs',
  OFFICIAL_SIGNATORY: 'Signataire Officiel',
  VIEWER: 'Lecteur',
};

// Status labels
export const TENANT_STATUS_LABELS: Record<TenantStatus, string> = {
  ACTIVE: 'Actif',
  INACTIVE: 'Inactif',
  SUSPENDED: 'Suspendu',
};

export const DIPLOMA_STATUS_LABELS: Record<DiplomaStatus, string> = {
  DRAFT: 'Brouillon',
  PENDING: 'En attente',
  SIGNED: 'Signé',
  PUBLISHED: 'Publié',
  REVOKED: 'Révoqué',
};

export const TENANT_TYPE_LABELS: Record<TenantType, string> = {
  MAIN: 'Ministère',
  UNIVERSITY: 'Université',
  FACULTY: 'Faculté',
  DEPARTMENT: 'Département',
  INSTITUTION: 'Institution',
};

export const LEGAL_STATUS_LABELS: Record<LegalStatus, string> = {
  PUBLIC: 'Public',
  PRIVATE_IPES: 'Privé (IPES)',
};

// Excel Import types
export interface ExcelImportResult {
  success: boolean;
  summary: {
    total: number;
    imported: number;
    errors: number;
    duplicates: number;
  };
  details: {
    success: Array<{ row: number; id: string; matricule: string; name: string }>;
    errors: Array<{ row: number; error: string; data?: unknown }>;
    duplicates: Array<{ row: number; matricule: string; existingId: string }>;
  };
}

// Excel Column Mapping for import
export const EXCEL_COLUMN_MAPPING: Record<string, string> = {
  'N': 'Numéro',
  'NOM': 'Nom complet',
  'GENRE': 'Genre (M/F)',
  'MATRICULE': 'Matricule',
  'DATE_NAIS': 'Date de naissance',
  'LIEU_NAIS': 'Lieu de naissance',
  'NATIONALITE': 'Nationalité',
  'L1': 'Note L1',
  'L2': 'Note L2',
  'L3': 'Note L3',
  'M1': 'Note M1',
  'M2': 'Note M2',
  'D1': 'Note D1',
  'D2': 'Note D2',
  'D3': 'Note D3',
  'MOYENNE': 'Moyenne',
  'MENTION': 'Mention',
  'MENTION_A_NTREE': 'Mention à l\'entrée',
  'ENTREE': 'Année d\'entrée',
  'FILIERE': 'Filière',
  'SPECIALITE': 'Spécialité',
  'OPTION': 'Option',
  'DATE_JURY': 'Date jury',
  'SESSION': 'Session',
  'ETABLISSEMENT': 'Établissement',
  'ETABLISSEMENT_A': 'Autre établissement',
  'DIPLOME': 'Type diplôme',
  'DIPLOME_A': 'Autre diplôme',
  'GPA': 'GPA',
  'CREDITS': 'Crédits',
  'OBSERVATIONS': 'Observations',
};

// Colors
export const DIPLOMA_STATUS_COLORS: Record<DiplomaStatus, string> = {
  DRAFT: 'bg-gray-100 text-gray-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  SIGNED: 'bg-blue-100 text-blue-800',
  PUBLISHED: 'bg-green-100 text-green-800',
  REVOKED: 'bg-red-100 text-red-800',
};

export const TENANT_TYPE_COLORS: Record<TenantType, string> = {
  MAIN: 'bg-purple-100 text-purple-800',
  UNIVERSITY: 'bg-blue-100 text-blue-800',
  FACULTY: 'bg-green-100 text-green-800',
  DEPARTMENT: 'bg-orange-100 text-orange-800',
  INSTITUTION: 'bg-teal-100 text-teal-800',
};

// Batch Sign Result
export interface BatchSignResult {
  success: boolean;
  signatory: {
    id: string;
    name: string;
    title: string;
  };
  summary: {
    total: number;
    signed: number;
    alreadySigned: number;
    failed: number;
  };
  details: {
    success: Array<{ diplomaId: string; matricule: string; name: string; allSigned: boolean }>;
    alreadySigned: Array<{ diplomaId: string; matricule: string; name: string; signedAt: string }>;
    failed: Array<{ diplomaId: string; error: string }>;
  };
}

// Signatory Form Data - Pour créer un profil signataire pour un utilisateur
export interface SignatoryFormData {
  userId: string;         // ID de l'utilisateur existant
  title: string;          // Titre: "Recteur", "Directeur", "Doyen"
  signatureImage?: string;
  stampImage?: string;
  sealImage?: string;
  position?: string;
  order?: number;
  canSignBatch?: boolean;
  requirePassword?: boolean;
}

// Signatory Credentials
export interface SignatoryCredentials {
  email: string;
  password: string;
  message: string;
}

// Academic Year types
export interface AcademicYear {
  id: string;
  tenantId: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
  tenant?: Tenant;
  _count?: {
    diplomas: number;
  };
}

// Class Level types
export interface ClassLevel {
  id: string;
  tenantId: string;
  name: string;
  code?: string;
  level: number;
  cycle?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
  tenant?: Tenant;
  _count?: {
    diplomas: number;
  };
}

// Import Configuration
export interface ImportConfig {
  tenantId: string;
  academicYearId: string;
  classLevelId: string;
  autoSeal: boolean;
}

// Import Form Data
export interface ImportFormData {
  tenantId: string;
  academicYearId: string;
  classLevelId: string;
  autoSeal: boolean;
}
