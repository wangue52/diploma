'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import type { 
  User, AuthUser, Tenant, Diploma, DashboardStats, AuditLog,
  DiplomaFormData, ExcelImportResult, Signatory, DiplomaSignature, BatchSignResult, SignatoryFormData
} from '@/types'
import { useToast } from '@/hooks/use-toast'

// Types
type View = 'dashboard' | 'tenants' | 'diplomas' | 'users' | 'verify' | 'audit' | 'signatories' | 'classLevels' | 'academicYears' | 'archives'
type ModalType = 'none' | 'tenant' | 'diploma' | 'user' | 'import' | 'preview' | 'signatory' | 'batchSign' | 'viewSignatures' | 'classLevel' | 'academicYear' | 'importWizard' | 'archive' | 'settings'
type SortDirection = 'asc' | 'desc'

// Pagination Settings Interface
interface PaginationSettings {
  pageSize: number
  page: number
}

// Column Visibility Interface
interface ColumnConfig {
  key: string
  label: string
  visible: boolean
  sortable?: boolean
}

// Local Storage Hook
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setValue = (value: T | ((prev: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore))
      }
    } catch (error) {
      console.error('Error saving to localStorage:', error)
    }
  }

  return [storedValue, setValue]
}

// Icons
const Icons = {
  Dashboard: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  Tenants: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
  Diplomas: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  Users: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  User: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  Verify: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  Audit: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>,
  Logout: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>,
  Plus: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  Edit: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
  Delete: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
  Upload: () => <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>,
  Download: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>,
  Close: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  Seal: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  PDF: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>,
  Eye: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>,
  Check: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
  Warning: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  Signatory: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>,
  Pen: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>,
  Image: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  Checkbox: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  CheckboxEmpty: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  ClassLevel: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
  AcademicYear: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  Settings: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  ChevronLeft: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>,
  ChevronRight: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>,
  Archive: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>,
  Menu: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>,
  Sort: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" /></svg>,
  SortAsc: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>,
  SortDesc: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>,
  Filter: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>,
  Search: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
  Columns: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" /></svg>,
  Spinner: () => <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>,
  Empty: () => <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>,
  Key: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>,
  Copy: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>,
  X: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
}

// Constants
const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrateur',
  SYSTEM_OWNER: 'Propriétaire Système',
  RECTOR: 'Recteur',
  DIRECTOR: 'Directeur',
  INSTITUTION_ADMIN: 'Admin Institution',
  USER_MANAGER: 'Gestionnaire Utilisateurs',
  OFFICIAL_SIGNATORY: 'Signataire Officiel',
  VIEWER: 'Lecteur',
}

const DIPLOMA_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Brouillon',
  PENDING: 'En attente',
  SIGNED: 'Signé',
  PUBLISHED: 'Publié',
  REVOKED: 'Révoqué',
}

const DIPLOMA_STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  SIGNED: 'bg-blue-100 text-blue-800',
  PUBLISHED: 'bg-green-100 text-green-800',
  REVOKED: 'bg-red-100 text-red-800',
}

const TENANT_TYPE_LABELS: Record<string, string> = {
  MAIN: 'Ministère',
  UNIVERSITY: 'Université',
  FACULTY: 'Faculté',
  DEPARTMENT: 'Département',
  INSTITUTION: 'Institution',
}

const EXCEL_COLUMNS_INFO = [
  { col: 'N', desc: 'Numéro d\'ordre' },
  { col: 'NOM', desc: 'Nom complet de l\'étudiant' },
  { col: 'GENRE', desc: 'M ou F' },
  { col: 'MATRICULE', desc: 'Matricule unique' },
  { col: 'DATE_NAIS', desc: 'Date de naissance (JJ/MM/AAAA)' },
  { col: 'LIEU_NAIS', desc: 'Lieu de naissance' },
  { col: 'L1', desc: 'Note année 1' },
  { col: 'L2', desc: 'Note année 2' },
  { col: 'L3', desc: 'Note année 3' },
  { col: 'MOYENNE', desc: 'Moyenne générale' },
  { col: 'MENTION', desc: 'Mention obtenue' },
  { col: 'MENTION_A_NTREE', desc: 'Mention à l\'entrée' },
  { col: 'ENTREE', desc: 'Année d\'entrée' },
  { col: 'FILIERE', desc: 'Filière d\'études' },
  { col: 'SPECIALITE', desc: 'Spécialité' },
  { col: 'OPTION', desc: 'Option choisie' },
  { col: 'DATE_JURY', desc: 'Date du jury' },
  { col: 'SESSION', desc: 'Session d\'examen' },
  { col: 'ETABLISSEMENT', desc: 'Établissement' },
  { col: 'ETABLISSEMENT_A', desc: 'Autre établissement' },
  { col: 'DIPLOME', desc: 'Type de diplôme' },
  { col: 'DIPLOME_A', desc: 'Autre diplôme' },
]

// Default column configurations for tables
const DEFAULT_DIPLOMA_COLUMNS: ColumnConfig[] = [
  { key: 'studentMatricule', label: 'Matricule', visible: true, sortable: true },
  { key: 'studentName', label: 'Nom', visible: true, sortable: true },
  { key: 'degreeType', label: 'Diplôme', visible: true, sortable: true },
  { key: 'fieldOfStudy', label: 'Filière', visible: true, sortable: true },
  { key: 'average', label: 'Moyenne', visible: true, sortable: true },
  { key: 'mention', label: 'Mention', visible: true, sortable: false },
  { key: 'signatureCount', label: 'Signatures', visible: true, sortable: true },
  { key: 'status', label: 'Statut', visible: true, sortable: true },
  { key: 'actions', label: 'Actions', visible: true, sortable: false },
]

const DEFAULT_USER_COLUMNS: ColumnConfig[] = [
  { key: 'name', label: 'Nom', visible: true, sortable: true },
  { key: 'email', label: 'Email', visible: true, sortable: true },
  { key: 'role', label: 'Rôle', visible: true, sortable: true },
  { key: 'isActive', label: 'Statut', visible: true, sortable: true },
  { key: 'actions', label: 'Actions', visible: true, sortable: false },
]

const DEFAULT_TENANT_COLUMNS: ColumnConfig[] = [
  { key: 'name', label: 'Nom', visible: true, sortable: true },
  { key: 'type', label: 'Type', visible: true, sortable: true },
  { key: 'status', label: 'Statut', visible: true, sortable: true },
  { key: 'diplomas', label: 'Diplômes', visible: true, sortable: true },
  { key: 'actions', label: 'Actions', visible: true, sortable: false },
]

const DEFAULT_AUDIT_COLUMNS: ColumnConfig[] = [
  { key: 'createdAt', label: 'Date', visible: true, sortable: true },
  { key: 'action', label: 'Action', visible: true, sortable: true },
  { key: 'user', label: 'Utilisateur', visible: true, sortable: true },
  { key: 'entityType', label: 'Type', visible: true, sortable: false },
  { key: 'success', label: 'Statut', visible: true, sortable: true },
]

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

export default function Home() {
  // Toast hook
  const { toast } = useToast()
  
  // Auth state
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  
  // Responsive state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [windowWidth, setWindowWidth] = useState<number>(0)
  
  // Pagination state (persisted to localStorage)
  const [diplomaPagination, setDiplomaPagination] = useLocalStorage<PaginationSettings>('diplomaPagination', { pageSize: 10, page: 1 })
  const [userPagination, setUserPagination] = useLocalStorage<PaginationSettings>('userPagination', { pageSize: 10, page: 1 })
  const [tenantPagination, setTenantPagination] = useLocalStorage<PaginationSettings>('tenantPagination', { pageSize: 10, page: 1 })
  const [auditPagination, setAuditPagination] = useLocalStorage<PaginationSettings>('auditPagination', { pageSize: 10, page: 1 })
  const [signatoryPagination, setSignatoryPagination] = useLocalStorage<PaginationSettings>('signatoryPagination', { pageSize: 10, page: 1 })
  const [classLevelPagination, setClassLevelPagination] = useLocalStorage<PaginationSettings>('classLevelPagination', { pageSize: 10, page: 1 })
  const [academicYearPagination, setAcademicYearPagination] = useLocalStorage<PaginationSettings>('academicYearPagination', { pageSize: 10, page: 1 })
  const [archivePagination, setArchivePagination] = useLocalStorage<PaginationSettings>('archivePagination', { pageSize: 10, page: 1 })
  
  // Column visibility state (persisted to localStorage)
  const [diplomaColumns, setDiplomaColumns] = useLocalStorage<ColumnConfig[]>('diplomaColumns', DEFAULT_DIPLOMA_COLUMNS)
  const [userColumns, setUserColumns] = useLocalStorage<ColumnConfig[]>('userColumns', DEFAULT_USER_COLUMNS)
  const [tenantColumns, setTenantColumns] = useLocalStorage<ColumnConfig[]>('tenantColumns', DEFAULT_TENANT_COLUMNS)
  const [auditColumns, setAuditColumns] = useLocalStorage<ColumnConfig[]>('auditColumns', DEFAULT_AUDIT_COLUMNS)
  
  // Search and filter state
  const [diplomaSearch, setDiplomaSearch] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [tenantSearch, setTenantSearch] = useState('')
  const [auditSearch, setAuditSearch] = useState('')
  const [diplomaStatusFilter, setDiplomaStatusFilter] = useState<string>('')
  
  // Sort state
  const [diplomaSort, setDiplomaSort] = useState<{ key: string; direction: SortDirection }>({ key: 'createdAt', direction: 'desc' })
  const [userSort, setUserSort] = useState<{ key: string; direction: SortDirection }>({ key: 'name', direction: 'asc' })
  const [tenantSort, setTenantSort] = useState<{ key: string; direction: SortDirection }>({ key: 'name', direction: 'asc' })
  const [auditSort, setAuditSort] = useState<{ key: string; direction: SortDirection }>({ key: 'createdAt', direction: 'desc' })
  
  // Column visibility dropdown
  const [showColumnDropdown, setShowColumnDropdown] = useState<string | null>(null)
  
  // View state
  const [view, setView] = useState<View>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  
  // Data state
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [diplomas, setDiplomas] = useState<Diploma[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [signatories, setSignatories] = useState<Signatory[]>([])
  const [classLevels, setClassLevels] = useState<any[]>([])
  const [academicYears, setAcademicYears] = useState<any[]>([])
  const [archives, setArchives] = useState<any[]>([])
  
  // Modal state
  const [modal, setModal] = useState<ModalType>('none')
  const [previousModal, setPreviousModal] = useState<ModalType>('none')
  const [editingItem, setEditingItem] = useState<any>(null)
  const [previewDiploma, setPreviewDiploma] = useState<Diploma | null>(null)
  const [viewingDiplomaSignatures, setViewingDiplomaSignatures] = useState<DiplomaSignature[]>([])
  
  // Import state
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<ExcelImportResult | null>(null)
  const [autoSeal, setAutoSeal] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Batch sign state
  const [batchSignDiplomaIds, setBatchSignDiplomaIds] = useState<string[]>([])
  const [batchSignSignatoryId, setBatchSignSignatoryId] = useState<string>('')
  const [batchSigning, setBatchSigning] = useState(false)
  const [batchSignResult, setBatchSignResult] = useState<BatchSignResult | null>(null)
  const [batchSignNotes, setBatchSignNotes] = useState('')
  
  // Signatory upload state
  const [uploadingImage, setUploadingImage] = useState(false)
  const signatorySignatureInputRef = useRef<HTMLInputElement>(null)
  const signatoryStampInputRef = useRef<HTMLInputElement>(null)
  
  // Form state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [tenantForm, setTenantForm] = useState<{
    name: string; slug: string; type: string; description: string;
    contactEmail: string; legalStatus: string; parentId: string;
    maxUsers: number; maxDiplomas: number; storageQuotaMb: number;
  }>({
    name: '', slug: '', type: 'UNIVERSITY', description: '',
    contactEmail: '', legalStatus: 'PUBLIC', parentId: '',
    maxUsers: 100, maxDiplomas: 5000, storageQuotaMb: 5000,
  })
  const [diplomaForm, setDiplomaForm] = useState<DiplomaFormData & { requiredSignatures?: number; selectedSignatoryIds?: string[] }>({
    studentMatricule: '', studentName: '', gender: '', dateOfBirth: '',
    placeOfBirth: '', nationality: 'Camerounaise', noteL1: undefined,
    noteL2: undefined, noteL3: undefined, average: undefined,
    entryMention: '', entryYear: undefined, degreeType: 'Master',
    degreeTypeOther: '', fieldOfStudy: '', specialization: '', option: '',
    establishment: '', establishmentOther: '', graduationDate: '',
    session: '', mention: '', gpa: undefined, notes: '', requiredSignatures: 2,
    selectedSignatoryIds: [],
  })
  const [userForm, setUserForm] = useState<{
    email: string; name: string; role: string; password: string;
  }>({
    email: '', name: '', role: 'VIEWER', password: '',
  })
  const [signatoryForm, setSignatoryForm] = useState<SignatoryFormData>({
    userId: '', title: '', canSignBatch: true, requirePassword: false,
  })
  const [classLevelForm, setClassLevelForm] = useState({
    name: '', code: '', level: 1, cycle: '', isActive: true, tenantId: ''
  })
  const [academicYearForm, setAcademicYearForm] = useState({
    name: '', startDate: '', endDate: '', isCurrent: false
  })

  // Import wizard state
  const [importWizardStep, setImportWizardStep] = useState(1)
  const [importTenantId, setImportTenantId] = useState('')
  const [importClassLevelId, setImportClassLevelId] = useState('')
  const [importAcademicYearId, setImportAcademicYearId] = useState('')
  const [importWizardAcademicYears, setImportWizardAcademicYears] = useState<any[]>([])
  const [importWizardClassLevels, setImportWizardClassLevels] = useState<any[]>([])
  const [loadingWizardData, setLoadingWizardData] = useState(false)
  
  // Archive state
  const [archiving, setArchiving] = useState(false)
  const [archiveToProcess, setArchiveToProcess] = useState<any>(null)
  
  // Notification state
  const [notification, setNotification] = useState<{type: 'success' | 'error', message: string} | null>(null)
  
  // Verification state
  const [verifyCode, setVerifyCode] = useState('')
  const [verifyResult, setVerifyResult] = useState<{
    verified: boolean
    diploma?: any
    message?: string
  } | null>(null)
  const [verifying, setVerifying] = useState(false)
  
  // Signatory credentials state
  const [signatoryCredentials, setSignatoryCredentials] = useState<{
    email: string;
    password: string;
    message: string;
    signatoryName: string;
    tenantName: string;
  } | null>(null)
  const [showCredentials, setShowCredentials] = useState(false)
  
  // User credentials state
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [regeneratedPassword, setRegeneratedPassword] = useState<{
    userName: string;
    email: string;
    password: string;
  } | null>(null)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [exportingCredentials, setExportingCredentials] = useState(false)
  
  // Application settings state
  const [appSettings, setAppSettings] = useState<{
    appLogo: string | null;
    appName: string;
    appTagline: string;
  }>({
    appLogo: null,
    appName: 'DiplomaSecure Pro',
    appTagline: 'Plateforme de Certification Académique'
  })

  // Print credentials function
  const handlePrintCredentials = () => {
    if (!signatoryCredentials) return
    
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    
    const appName = appSettings.appName || 'DiplomaSecure Pro'
    const appLogoHtml = appSettings.appLogo 
      ? `<img src="${appSettings.appLogo}" alt="Logo" style="max-width: 48px; max-height: 48px; margin-right: 8px;" />`
      : '<span style="font-size: 24px;">🎓</span>'
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Identifiants de connexion - ${signatoryCredentials.signatoryName}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; max-width: 600px; margin: 0 auto; background: #f5f5f5; }
          .card { background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); border: 2px solid #1e3a5f; }
          .header { text-align: center; border-bottom: 2px solid #1e3a5f; padding-bottom: 20px; margin-bottom: 24px; display: flex; align-items: center; justify-content: center; }
          .logo { font-size: 24px; font-weight: bold; color: #1e3a5f; margin-bottom: 8px; display: flex; align-items: center; justify-content: center; }
          .title { font-size: 18px; color: #666; }
          .warning { background: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 16px; margin-bottom: 24px; text-align: center; }
          .warning-icon { font-size: 24px; margin-bottom: 8px; }
          .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee; }
          .info-label { color: #666; font-size: 14px; }
          .info-value { font-weight: 600; color: #1e3a5f; }
          .credentials-box { background: #f8fafc; border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0; }
          .credential-item { margin-bottom: 16px; }
          .credential-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
          .credential-value { font-size: 18px; font-family: 'Courier New', monospace; background: #1e3a5f; color: white; padding: 12px 16px; border-radius: 8px; word-break: break-all; }
          .footer { text-align: center; margin-top: 24px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px; }
          @media print { body { background: white; } .card { box-shadow: none; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div class="logo">${appLogoHtml} ${appName}</div>
          </div>
          <div class="title" style="text-align: center; margin-bottom: 16px;">Identifiants de Connexion</div>
          <div class="warning">
            <div class="warning-icon">⚠️</div>
            <strong>CONFIDENTIEL</strong><br>
            Ces identifiants sont personnels et ne doivent pas être partagés.
          </div>
          <div class="info-row">
            <span class="info-label">Organisation</span>
            <span class="info-value">${signatoryCredentials.tenantName}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Signataire</span>
            <span class="info-value">${signatoryCredentials.signatoryName}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Date de création</span>
            <span class="info-value">${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</span>
          </div>
          <div class="credentials-box">
            <div class="credential-item">
              <div class="credential-label">Adresse email (identifiant)</div>
              <div class="credential-value">${signatoryCredentials.email}</div>
            </div>
            <div class="credential-item">
              <div class="credential-label">Mot de passe</div>
              <div class="credential-value">${signatoryCredentials.password}</div>
            </div>
          </div>
          <div class="footer">
            <p>Ce document a été généré automatiquement par ${appName}.</p>
            <p>Veuillez changer votre mot de passe après la première connexion.</p>
          </div>
        </div>
        <script>window.print();</script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Check auth on mount
  useEffect(() => {
    checkAuth()
  }, [])

  // Window resize listener for responsive design
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth)
      if (window.innerWidth < 768) {
        setMobileMenuOpen(false)
      }
    }
    
    // Set initial width
    if (typeof window !== 'undefined') {
      setWindowWidth(window.innerWidth)
      window.addEventListener('resize', handleResize)
    }
    
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize)
      }
    }
  }, [])

  // Reset pagination when search/filter changes
  useEffect(() => {
    setDiplomaPagination(prev => ({ ...prev, page: 1 }))
  }, [diplomaSearch, diplomaStatusFilter])
  
  useEffect(() => {
    setUserPagination(prev => ({ ...prev, page: 1 }))
  }, [userSearch])
  
  useEffect(() => {
    setTenantPagination(prev => ({ ...prev, page: 1 }))
  }, [tenantSearch])
  
  useEffect(() => {
    setAuditPagination(prev => ({ ...prev, page: 1 }))
  }, [auditSearch])

  // Close mobile menu when changing view
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [view])

  // Load data when view changes
  useEffect(() => {
    if (user) {
      loadData()
      loadAppSettings()
    }
  }, [user, view])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
      }
    } catch {
      // Not logged in
    } finally {
      setLoading(false)
    }
  }

  const loadAppSettings = async () => {
    try {
      const res = await fetch('/api/settings')
      if (res.ok) {
        const data = await res.json()
        setAppSettings({
          appLogo: data.appLogo || null,
          appName: data.appName || 'DiplomaSecure Pro',
          appTagline: data.appTagline || 'Plateforme de Certification Académique'
        })
      }
    } catch (error) {
      console.error('Error loading app settings:', error)
    }
  }

  const loadData = async () => {
    switch (view) {
      case 'dashboard':
        const statsRes = await fetch('/api/dashboard')
        if (statsRes.ok) {
          const data = await statsRes.json()
          setStats(data.stats || data)
        }
        break
      case 'tenants':
        const tenantsRes = await fetch('/api/tenants')
        if (tenantsRes.ok) {
          const data = await tenantsRes.json()
          setTenants(data.tenants || data)
        }
        break
      case 'diplomas':
        const diplomasRes = await fetch('/api/diplomas')
        if (diplomasRes.ok) {
          const data = await diplomasRes.json()
          setDiplomas(data.diplomas || data)
        }
        break
      case 'users':
        const usersRes = await fetch('/api/users')
        if (usersRes.ok) {
          const data = await usersRes.json()
          setUsers(data.users || data)
        }
        break
      case 'audit':
        const auditRes = await fetch('/api/audit')
        if (auditRes.ok) {
          const data = await auditRes.json()
          setAuditLogs(data.logs || data)
        }
        break
      case 'signatories':
        const signatoriesRes = await fetch('/api/signatories')
        if (signatoriesRes.ok) {
          const data = await signatoriesRes.json()
          setSignatories(data)
        }
        break
      case 'classLevels':
        const classLevelsRes = await fetch('/api/class-levels')
        if (classLevelsRes.ok) {
          const data = await classLevelsRes.json()
          setClassLevels(data)
        }
        break
      case 'academicYears':
        const academicYearsRes = await fetch('/api/academic-years')
        if (academicYearsRes.ok) {
          const data = await academicYearsRes.json()
          setAcademicYears(data)
        }
        break
      case 'archives':
        const archivesRes = await fetch('/api/archives')
        if (archivesRes.ok) {
          const data = await archivesRes.json()
          setArchives(data)
        }
        break
    }
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    toast({
      title: type === 'success' ? 'Succès' : 'Erreur',
      description: message,
      variant: type === 'error' ? 'destructive' : 'default',
    })
  }

  // Pagination helpers
  const paginate = <T,>(items: T[], page: number, pageSize: number): T[] => {
    const startIndex = (page - 1) * pageSize
    return items.slice(startIndex, startIndex + pageSize)
  }

  const getTotalPages = (total: number, pageSize: number): number => {
    return Math.ceil(total / pageSize)
  }

  // Sorting helpers
  const sortItems = <T,>(items: T[], sortKey: string, direction: SortDirection): T[] => {
    if (!sortKey) return items
    
    return [...items].sort((a, b) => {
      const aValue = (a as any)[sortKey]
      const bValue = (b as any)[sortKey]
      
      if (aValue === null || aValue === undefined) return 1
      if (bValue === null || bValue === undefined) return -1
      
      let comparison = 0
      if (typeof aValue === 'string') {
        comparison = aValue.localeCompare(bValue)
      } else if (typeof aValue === 'number') {
        comparison = aValue - bValue
      } else if (aValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime()
      }
      
      return direction === 'asc' ? comparison : -comparison
    })
  }

  // Search/filter helpers
  const filterDiplomas = useCallback((items: Diploma[]) => {
    let filtered = items
    if (diplomaSearch) {
      const search = diplomaSearch.toLowerCase()
      filtered = filtered.filter(d => 
        d.studentName.toLowerCase().includes(search) ||
        d.studentMatricule.toLowerCase().includes(search) ||
        d.fieldOfStudy.toLowerCase().includes(search) ||
        d.degreeType.toLowerCase().includes(search)
      )
    }
    if (diplomaStatusFilter) {
      filtered = filtered.filter(d => d.status === diplomaStatusFilter)
    }
    return filtered
  }, [diplomaSearch, diplomaStatusFilter])

  const filterUsers = useCallback((items: User[]) => {
    if (!userSearch) return items
    const search = userSearch.toLowerCase()
    return items.filter(u => 
      u.name.toLowerCase().includes(search) ||
      u.email.toLowerCase().includes(search)
    )
  }, [userSearch])

  const filterTenants = useCallback((items: Tenant[]) => {
    if (!tenantSearch) return items
    const search = tenantSearch.toLowerCase()
    return items.filter(t => 
      t.name.toLowerCase().includes(search) ||
      t.contactEmail.toLowerCase().includes(search)
    )
  }, [tenantSearch])

  const filterAuditLogs = useCallback((items: AuditLog[]) => {
    if (!auditSearch) return items
    const search = auditSearch.toLowerCase()
    return items.filter(log => 
      log.action.toLowerCase().includes(search) ||
      (log.user?.name || '').toLowerCase().includes(search) ||
      log.entityType?.toLowerCase().includes(search)
    )
  }, [auditSearch])

  // Toggle column visibility
  const toggleColumn = (tableType: 'diploma' | 'user' | 'tenant' | 'audit', key: string) => {
    const updater = (columns: ColumnConfig[]) => 
      columns.map(col => col.key === key ? { ...col, visible: !col.visible } : col)
    
    switch (tableType) {
      case 'diploma':
        setDiplomaColumns(updater)
        break
      case 'user':
        setUserColumns(updater)
        break
      case 'tenant':
        setTenantColumns(updater)
        break
      case 'audit':
        setAuditColumns(updater)
        break
    }
  }

  // Handle sort toggle
  const handleSort = (tableType: 'diploma' | 'user' | 'tenant' | 'audit', key: string) => {
    const toggle = (current: { key: string; direction: SortDirection }) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' as SortDirection : 'asc' as SortDirection
    })
    
    switch (tableType) {
      case 'diploma':
        setDiplomaSort(current => toggle(current))
        break
      case 'user':
        setUserSort(current => toggle(current))
        break
      case 'tenant':
        setTenantSort(current => toggle(current))
        break
      case 'audit':
        setAuditSort(current => toggle(current))
        break
    }
  }

  // Memoized filtered and sorted data
  const filteredDiplomas = useMemo(() => {
    const filtered = filterDiplomas(diplomas)
    return sortItems(filtered, diplomaSort.key, diplomaSort.direction)
  }, [diplomas, filterDiplomas, diplomaSort])

  const filteredUsers = useMemo(() => {
    const filtered = filterUsers(users)
    return sortItems(filtered, userSort.key, userSort.direction)
  }, [users, filterUsers, userSort])

  const filteredTenants = useMemo(() => {
    const filtered = filterTenants(tenants)
    return sortItems(filtered, tenantSort.key, tenantSort.direction)
  }, [tenants, filterTenants, tenantSort])

  const filteredAuditLogs = useMemo(() => {
    const filtered = filterAuditLogs(auditLogs)
    return sortItems(filtered, auditSort.key, auditSort.direction)
  }, [auditLogs, filterAuditLogs, auditSort])

  // Paginated data
  const paginatedDiplomas = useMemo(() => 
    paginate(filteredDiplomas, diplomaPagination.page, diplomaPagination.pageSize),
    [filteredDiplomas, diplomaPagination]
  )

  const paginatedUsers = useMemo(() => 
    paginate(filteredUsers, userPagination.page, userPagination.pageSize),
    [filteredUsers, userPagination]
  )

  const paginatedTenants = useMemo(() => 
    paginate(filteredTenants, tenantPagination.page, tenantPagination.pageSize),
    [filteredTenants, tenantPagination]
  )

  const paginatedAuditLogs = useMemo(() => 
    paginate(filteredAuditLogs, auditPagination.page, auditPagination.pageSize),
    [filteredAuditLogs, auditPagination]
  )

  const paginatedSignatories = useMemo(() => 
    paginate(signatories, signatoryPagination.page, signatoryPagination.pageSize),
    [signatories, signatoryPagination]
  )

  const paginatedClassLevels = useMemo(() => 
    paginate(classLevels, classLevelPagination.page, classLevelPagination.pageSize),
    [classLevels, classLevelPagination]
  )

  const paginatedAcademicYears = useMemo(() => 
    paginate(academicYears, academicYearPagination.page, academicYearPagination.pageSize),
    [academicYears, academicYearPagination]
  )

  const paginatedArchives = useMemo(() => 
    paginate(archives, archivePagination.page, archivePagination.pageSize),
    [archives, archivePagination]
  )

  // Auth handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setLoginForm({ email: '', password: '' })
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur de connexion')
      }
    } catch {
      showNotification('error', 'Erreur de connexion')
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    setView('dashboard')
  }

  // Tenant handlers
  const handleSaveTenant = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingItem ? `/api/tenants/${editingItem.id}` : '/api/tenants'
      const method = editingItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tenantForm),
      })
      if (res.ok) {
        showNotification('success', editingItem ? 'Tenant modifié' : 'Tenant créé')
        setModal('none')
        setEditingItem(null)
        setTenantForm({
          name: '', slug: '', type: 'UNIVERSITY', description: '',
          contactEmail: '', legalStatus: 'PUBLIC', parentId: '',
          maxUsers: 100, maxDiplomas: 5000, storageQuotaMb: 5000,
        })
        loadData()
      }
    } catch {
      showNotification('error', 'Erreur lors de la sauvegarde')
    }
  }

  const handleDeleteTenant = async (id: string) => {
    if (!confirm('Supprimer ce tenant ?')) return
    try {
      await fetch(`/api/tenants/${id}`, { method: 'DELETE' })
      showNotification('success', 'Tenant supprimé')
      loadData()
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  // Diploma handlers
  const handleSaveDiploma = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      // Validate required fields
      if (!diplomaForm.studentMatricule || !diplomaForm.studentName || !diplomaForm.fieldOfStudy) {
        showNotification('error', 'Veuillez remplir tous les champs requis: Matricule, Nom, Filière')
        return
      }
      
      const url = editingItem ? `/api/diplomas/${editingItem.id}` : '/api/diplomas'
      const method = editingItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(diplomaForm),
      })
      const data = await res.json()
      if (res.ok) {
        showNotification('success', editingItem ? 'Diplôme modifié' : 'Diplôme créé')
        setModal('none')
        setEditingItem(null)
        resetDiplomaForm()
        loadData()
      } else {
        showNotification('error', data.error || 'Erreur lors de la sauvegarde')
      }
    } catch (err) {
      console.error('Diploma save error:', err)
      showNotification('error', 'Erreur lors de la sauvegarde')
    }
  }

  const resetDiplomaForm = () => {
    setDiplomaForm({
      studentMatricule: '', studentName: '', gender: '', dateOfBirth: '',
      placeOfBirth: '', nationality: 'Camerounaise', noteL1: undefined,
      noteL2: undefined, noteL3: undefined, average: undefined,
      entryMention: '', entryYear: undefined, degreeType: 'Master',
      degreeTypeOther: '', fieldOfStudy: '', specialization: '', option: '',
      establishment: '', establishmentOther: '', graduationDate: '',
      session: '', mention: '', gpa: undefined, notes: '', requiredSignatures: 2,
      selectedSignatoryIds: [],
    })
  }

  const handleDeleteDiploma = async (id: string) => {
    if (!confirm('Supprimer ce diplôme ?')) return
    try {
      await fetch(`/api/diplomas/${id}`, { method: 'DELETE' })
      showNotification('success', 'Diplôme supprimé')
      loadData()
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  const handleSealDiploma = async (id: string) => {
    try {
      const res = await fetch(`/api/diplomas/${id}/seal`, { method: 'POST' })
      if (res.ok) {
        showNotification('success', 'Diplôme scellé avec succès')
        loadData()
      }
    } catch {
      showNotification('error', 'Erreur lors du scellement')
    }
  }

  const handleGeneratePDF = async (id: string) => {
    try {
      showNotification('success', 'Génération du PDF en cours...')
      const res = await fetch(`/api/diplomas/${id}/pdf`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        // Get filename from Content-Disposition header or use default
        const contentDisposition = res.headers.get('Content-Disposition')
        let filename = `diplome_${id}.pdf`
        if (contentDisposition) {
          const match = contentDisposition.match(/filename="?([^"]+)"?/)
          if (match) filename = match[1]
        }
        a.download = filename
        a.click()
        window.URL.revokeObjectURL(url)
        showNotification('success', 'PDF téléchargé avec succès')
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la génération du PDF')
      }
    } catch {
      showNotification('error', 'Erreur lors de la génération du PDF')
    }
  }

  // Verify diploma handler
  const handleVerifyDiploma = async () => {
    if (!verifyCode || verifyCode.length < 8) {
      showNotification('error', 'Veuillez entrer un code de vérification valide')
      return
    }
    
    setVerifying(true)
    setVerifyResult(null)
    
    try {
      const res = await fetch(`/api/verify/${verifyCode.trim()}`)
      const data = await res.json()
      
      setVerifyResult({
        verified: data.verified,
        diploma: data.diploma,
        message: data.message || data.error
      })
    } catch {
      setVerifyResult({
        verified: false,
        message: 'Erreur lors de la vérification. Veuillez réessayer.'
      })
    } finally {
      setVerifying(false)
    }
  }

  // View diploma signatures
  const handleViewSignatures = async (diplomaId: string) => {
    try {
      const res = await fetch(`/api/diplomas/${diplomaId}/signatories`)
      if (res.ok) {
        const data = await res.json()
        setViewingDiplomaSignatures(data.signatures || data || [])
        setModal('viewSignatures')
      }
    } catch {
      showNotification('error', 'Erreur lors de la récupération des signatures')
    }
  }

  // Batch sign handler
  const handleBatchSign = async () => {
    if (!batchSignSignatoryId || batchSignDiplomaIds.length === 0) {
      showNotification('error', 'Veuillez sélectionner un signataire et au moins un diplôme')
      return
    }

    setBatchSigning(true)
    setBatchSignResult(null)

    try {
      const res = await fetch('/api/diplomas/batch-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diplomaIds: batchSignDiplomaIds,
          signatoryId: batchSignSignatoryId,
          notes: batchSignNotes,
        }),
      })

      const result = await res.json()
      
      if (res.ok) {
        setBatchSignResult(result)
        if (result.summary.signed > 0) {
          showNotification('success', `${result.summary.signed} diplôme(s) signé(s) avec succès`)
          loadData()
        }
      } else {
        showNotification('error', result.error || 'Erreur lors de la signature en lot')
      }
    } catch {
      showNotification('error', 'Erreur lors de la signature en lot')
    } finally {
      setBatchSigning(false)
    }
  }

  // User handlers
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingItem ? `/api/users/${editingItem.id}` : '/api/users'
      const method = editingItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userForm),
      })
      if (res.ok) {
        showNotification('success', editingItem ? 'Utilisateur modifié' : 'Utilisateur créé')
        setModal('none')
        setEditingItem(null)
        setUserForm({ email: '', name: '', role: 'VIEWER', password: '' })
        loadData()
      }
    } catch {
      showNotification('error', 'Erreur lors de la sauvegarde')
    }
  }

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Supprimer cet utilisateur ?')) return
    try {
      await fetch(`/api/users/${id}`, { method: 'DELETE' })
      showNotification('success', 'Utilisateur supprimé')
      loadData()
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  // Regenerate password for a single user
  const handleRegeneratePassword = async (userId: string) => {
    try {
      const res = await fetch(`/api/users/${userId}/regenerate-password`, {
        method: 'POST',
      })
      if (res.ok) {
        const data = await res.json()
        setRegeneratedPassword({
          userName: data.user.name,
          email: data.user.email,
          password: data.newPassword
        })
        setShowPasswordModal(true)
        showNotification('success', 'Mot de passe régénéré')
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la régénération')
      }
    } catch {
      showNotification('error', 'Erreur lors de la régénération du mot de passe')
    }
  }

  // Export credentials for selected users
  const handleExportCredentials = async (generateNewPasswords: boolean = true) => {
    if (selectedUserIds.length === 0) {
      showNotification('error', 'Veuillez sélectionner au moins un utilisateur')
      return
    }
    
    setExportingCredentials(true)
    try {
      const res = await fetch('/api/users/export-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedUserIds,
          generateNewPasswords
        })
      })
      
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `identifiants-utilisateurs-${new Date().toISOString().split('T')[0]}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        showNotification('success', 'Identifiants exportés en PDF')
        setSelectedUserIds([])
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de l\'export')
      }
    } catch {
      showNotification('error', 'Erreur lors de l\'export des identifiants')
    } finally {
      setExportingCredentials(false)
    }
  }

  // Signatory handlers
  const handleSaveSignatory = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('handleSaveSignatory: Début de la sauvegarde', { editingItem, signatoryForm })
    
    // Validation côté client
    if (!editingItem && !signatoryForm.userId) {
      showNotification('error', 'Veuillez sélectionner un utilisateur')
      return
    }
    
    if (!signatoryForm.title) {
      showNotification('error', 'Veuillez saisir le titre')
      return
    }
    
    try {
      const url = editingItem ? `/api/signatories/${editingItem.id}` : '/api/signatories'
      const method = editingItem ? 'PUT' : 'POST'
      console.log('handleSaveSignatory: Envoi de la requête', { url, method })
      
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 secondes timeout
      
      try {
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(signatoryForm),
          signal: controller.signal,
        })
        
        clearTimeout(timeoutId)
        console.log('handleSaveSignatory: Réponse reçue', { status: res.status, ok: res.ok })
        
        const data = await res.json()
        console.log('handleSaveSignatory: Données', data)
        
        if (res.ok) {
          showNotification('success', editingItem ? 'Signataire modifié' : 'Signataire créé')
          setModal('none')
          setEditingItem(null)
          setSignatoryForm({
            userId: '', title: '', canSignBatch: true, requirePassword: false,
          })
          loadData()
        } else {
          showNotification('error', data.error || 'Erreur lors de la sauvegarde')
        }
      } catch (fetchError: any) {
        clearTimeout(timeoutId)
        if (fetchError.name === 'AbortError') {
          showNotification('error', 'La requête a pris trop de temps. Veuillez réessayer.')
        } else {
          throw fetchError
        }
      }
    } catch (error) {
      console.error('handleSaveSignatory: Erreur', error)
      showNotification('error', 'Erreur de connexion. Vérifiez votre réseau et réessayez.')
    }
  }

  // Regenerate signatory password
  const handleRegenerateSignatoryPassword = async (signatoryId: string) => {
    if (!confirm('Régénérer le mot de passe de ce signataire ? L\'ancien mot de passe ne sera plus valide.')) return
    
    try {
      const res = await fetch(`/api/signatories/${signatoryId}/regenerate-password`, {
        method: 'POST'
      })
      const data = await res.json()
      
      if (res.ok && data.credentials) {
        // Find signatory name
        const signatory = signatories.find(s => s.id === signatoryId)
        setSignatoryCredentials({
          email: data.credentials.email,
          password: data.credentials.password,
          message: data.credentials.message,
          signatoryName: signatory?.user?.name || 'Signataire',
          tenantName: signatory?.user?.name || stats?.tenant?.name || 'Organisation'
        })
        setShowCredentials(true)
        showNotification('success', 'Nouveau mot de passe généré')
      } else {
        showNotification('error', data.error || 'Erreur lors de la régénération')
      }
    } catch {
      showNotification('error', 'Erreur lors de la régénération du mot de passe')
    }
  }

  const handleDeleteSignatory = async (id: string) => {
    if (!confirm('Supprimer ce signataire ?')) return
    try {
      const res = await fetch(`/api/signatories/${id}`, { method: 'DELETE' })
      if (res.ok) {
        showNotification('success', 'Signataire supprimé')
        loadData()
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la suppression')
      }
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  const handleUploadSignatoryImage = async (signatoryId: string, type: 'signature' | 'stamp' | 'seal', file: File) => {
    setUploadingImage(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('type', type)

      const res = await fetch(`/api/signatories/${signatoryId}/upload`, {
        method: 'POST',
        body: formData,
      })

      if (res.ok) {
        showNotification('success', 'Image téléchargée avec succès')
        loadData()
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors du téléchargement')
      }
    } catch {
      showNotification('error', 'Erreur lors du téléchargement')
    } finally {
      setUploadingImage(false)
    }
  }

  // Class Level handlers
  const handleSaveClassLevel = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Vérifier que le tenantId est fourni pour une nouvelle classe
    if (!editingItem && !classLevelForm.tenantId) {
      showNotification('error', 'Veuillez sélectionner une faculté/organisme')
      return
    }
    
    try {
      const url = editingItem ? `/api/class-levels/${editingItem.id}` : '/api/class-levels'
      const method = editingItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(classLevelForm),
      })
      if (res.ok) {
        showNotification('success', editingItem ? 'Classe modifiée' : 'Classe créée')
        setModal('none')
        setEditingItem(null)
        setClassLevelForm({ name: '', code: '', level: 1, cycle: '', isActive: true, tenantId: '' })
        loadData()
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la sauvegarde')
      }
    } catch {
      showNotification('error', 'Erreur lors de la sauvegarde')
    }
  }

  const handleDeleteClassLevel = async (id: string) => {
    if (!confirm('Supprimer cette classe ?')) return
    try {
      const res = await fetch(`/api/class-levels/${id}`, { method: 'DELETE' })
      if (res.ok) {
        showNotification('success', 'Classe supprimée')
        loadData()
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la suppression')
      }
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  // Academic Year handlers
  const handleSaveAcademicYear = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingItem ? `/api/academic-years/${editingItem.id}` : '/api/academic-years'
      const method = editingItem ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(academicYearForm),
      })
      if (res.ok) {
        showNotification('success', editingItem ? 'Année scolaire modifiée' : 'Année scolaire créée')
        setEditingItem(null)
        setAcademicYearForm({ name: '', startDate: '', endDate: '', isCurrent: false })
        
        // Revenir au modal précédent s'il y en a un
        if (previousModal === 'import') {
          setModal('import')
          setPreviousModal('none')
          // Recharger les données du wizard et générales
          loadData()
          if (importTenantId) {
            loadWizardData(importTenantId)
          }
        } else {
          setModal('none')
          loadData()
        }
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la sauvegarde')
      }
    } catch {
      showNotification('error', 'Erreur lors de la sauvegarde')
    }
  }

  const handleDeleteAcademicYear = async (id: string) => {
    if (!confirm('Supprimer cette année scolaire ?')) return
    try {
      const res = await fetch(`/api/academic-years/${id}`, { method: 'DELETE' })
      if (res.ok) {
        showNotification('success', 'Année scolaire supprimée')
        loadData()
      } else {
        const error = await res.json()
        showNotification('error', error.error || 'Erreur lors de la suppression')
      }
    } catch {
      showNotification('error', 'Erreur lors de la suppression')
    }
  }

  // Archive handlers
  const handleArchiveYear = async () => {
    if (!archiveToProcess) return
    
    setArchiving(true)
    try {
      const res = await fetch('/api/archives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academicYearId: archiveToProcess.id }),
      })
      
      const result = await res.json()
      
      if (res.ok) {
        showNotification('success', `Année ${archiveToProcess.name} archivée avec ${result.archive.diplomaCount} diplômes`)
        setModal('none')
        setArchiveToProcess(null)
        loadData()
      } else {
        showNotification('error', result.error || 'Erreur lors de l\'archivage')
      }
    } catch {
      showNotification('error', 'Erreur lors de l\'archivage')
    } finally {
      setArchiving(false)
    }
  }

  const handleExportArchive = async (archiveId: string) => {
    try {
      const res = await fetch(`/api/archives/${archiveId}/export`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `archive_${archiveId}.json`
        a.click()
        window.URL.revokeObjectURL(url)
        showNotification('success', 'Archive exportée avec succès')
      } else {
        showNotification('error', 'Erreur lors de l\'export')
      }
    } catch {
      showNotification('error', 'Erreur lors de l\'export')
    }
  }

  // Excel Import handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    console.log('handleFileSelect:', file ? { name: file.name, size: file.size, type: file.type } : 'No file')
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv'
      ]
      if (validTypes.includes(file.type) || file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
        console.log('handleFileSelect: Fichier valide, mise à jour de importFile')
        setImportFile(file)
        setImportResult(null)
      } else {
        console.log('handleFileSelect: Format invalide')
        showNotification('error', 'Format de fichier non supporté. Utilisez .xlsx, .xls ou .csv')
      }
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    console.log('handleDrop:', file ? { name: file.name, size: file.size, type: file.type } : 'No file')
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv'
      ]
      if (validTypes.includes(file.type) || file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
        console.log('handleDrop: Fichier valide, mise à jour de importFile')
        setImportFile(file)
        setImportResult(null)
      } else {
        showNotification('error', 'Format de fichier non supporté. Utilisez .xlsx, .xls ou .csv')
      }
    }
  }

  const handleImport = async () => {
    if (!importFile) {
      console.log('handleImport: Pas de fichier sélectionné')
      showNotification('error', 'Aucun fichier sélectionné. Veuillez sélectionner un fichier Excel.')
      return
    }
    
    console.log('handleImport: Début de l\'import', {
      file: importFile.name,
      size: importFile.size,
      type: importFile.type,
      autoSeal,
      tenantId: importTenantId,
      classLevelId: importClassLevelId,
      academicYearId: importAcademicYearId
    })
    
    setImporting(true)
    setImportResult(null)
    
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      formData.append('autoSeal', String(autoSeal))
      if (importTenantId) formData.append('tenantId', importTenantId)
      if (importClassLevelId) formData.append('classLevelId', importClassLevelId)
      if (importAcademicYearId) formData.append('academicYearId', importAcademicYearId)
      
      console.log('handleImport: Envoi de la requête à /api/diplomas/import')
      
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 60000) // 60 secondes timeout
      
      const res = await fetch('/api/diplomas/import', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      
      console.log('handleImport: Réponse reçue', { status: res.status, ok: res.ok })
      
      const result = await res.json()
      console.log('handleImport: Résultat', result)
      
      if (res.ok) {
        setImportResult(result)
        setImportWizardStep(3)
        if (result.summary.imported > 0) {
          showNotification('success', `${result.summary.imported} diplôme(s) importé(s) avec succès`)
          loadData()
        } else if (result.summary.duplicates > 0) {
          showNotification('warning', `${result.summary.duplicates} doublon(s) détecté(s)`)
        }
      } else {
        showNotification('error', result.error || 'Erreur lors de l\'import')
      }
    } catch (error: any) {
      console.error('handleImport: Erreur', error)
      if (error.name === 'AbortError') {
        showNotification('error', 'L\'import a pris trop de temps. Veuillez réessayer.')
      } else {
        showNotification('error', `Erreur lors de l'import: ${error.message || 'Erreur inconnue'}`)
      }
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = async () => {
    try {
      const res = await fetch('/api/diplomas/import')
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'template_diplomes_diplomasecure.xlsx'
        a.click()
        window.URL.revokeObjectURL(url)
      }
    } catch {
      showNotification('error', 'Erreur lors du téléchargement du template')
    }
  }

  const resetImport = () => {
    setImportFile(null)
    setImportResult(null)
    setAutoSeal(false)
    setImportWizardStep(1)
    setImportTenantId('')
    setImportClassLevelId('')
    setImportAcademicYearId('')
    setImportWizardAcademicYears([])
    setImportWizardClassLevels([])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Fonction pour charger les années scolaires et classes pour un tenant spécifique dans le wizard
  const loadWizardData = async (tenantId: string) => {
    if (!tenantId) {
      setImportWizardAcademicYears([])
      setImportWizardClassLevels([])
      return
    }
    
    setLoadingWizardData(true)
    try {
      // Charger les années scolaires pour ce tenant
      const academicYearsRes = await fetch(`/api/academic-years?tenantId=${tenantId}`)
      if (academicYearsRes.ok) {
        const data = await academicYearsRes.json()
        setImportWizardAcademicYears(Array.isArray(data) ? data : [])
      } else {
        setImportWizardAcademicYears([])
      }

      // Charger les classes pour ce tenant
      const classLevelsRes = await fetch(`/api/class-levels?tenantId=${tenantId}`)
      if (classLevelsRes.ok) {
        const data = await classLevelsRes.json()
        setImportWizardClassLevels(Array.isArray(data) ? data : [])
      } else {
        setImportWizardClassLevels([])
      }
    } catch (error) {
      console.error('Erreur chargement données wizard:', error)
      setImportWizardAcademicYears([])
      setImportWizardClassLevels([])
    } finally {
      setLoadingWizardData(false)
    }
  }

  // Get active signatories with BOTH signature AND stamp/seal for batch signing
  const activeSignatoriesWithImages = signatories.filter(s => 
    s.isActive && s.signatureImage && (s.stampImage || s.sealImage)
  )

  // Get all active signatories (for display, including those without images)
  const allActiveSignatories = signatories.filter(s => s.isActive)

  // Diplomas that can be signed (DRAFT or PENDING)
  const signableDiplomas = diplomas.filter(d => 
    d.status === 'DRAFT' || d.status === 'PENDING'
  )

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a5f]"></div>
      </div>
    )
  }

  // Login view
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8a]">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#1e3a5f] mb-4 overflow-hidden">
              {appSettings.appLogo ? (
                <img src={appSettings.appLogo} alt="Logo" className="w-full h-full object-contain bg-white" />
              ) : (
                <Icons.Verify />
              )}
            </div>
            <h1 className="text-2xl font-bold text-[#1e3a5f]">{appSettings.appName}</h1>
            <p className="text-gray-500 mt-2">{appSettings.appTagline}</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
                placeholder="admin.rectorat@minesup.cm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 px-4 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-colors font-medium"
            >
              Se connecter
            </button>
          </form>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
            <p className="font-medium mb-2">Identifiants de démo :</p>
            <p>Email: admin.rectorat@minesup.cm</p>
            <p>Mot de passe: minesup2024</p>
          </div>
        </div>
      </div>
    )
  }

  // Main application
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        ${sidebarOpen ? 'md:w-64' : 'md:w-20'} 
        fixed md:static inset-y-0 left-0 z-50
        bg-[#1e3a5f] text-white transition-all duration-300 flex flex-col
      `}>
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#c9a227] flex items-center justify-center flex-shrink-0 overflow-hidden">
              {appSettings.appLogo ? (
                <img src={appSettings.appLogo} alt="Logo" className="w-full h-full object-contain bg-white rounded-lg" />
              ) : user?.tenant?.logoUrl ? (
                <img src={user.tenant.logoUrl} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <Icons.Verify />
              )}
            </div>
            {(sidebarOpen || windowWidth < 768) && (
              <div className="overflow-hidden">
                <h1 className="font-bold truncate">{appSettings.appName || user?.tenant?.name || 'DiplomaSecure'}</h1>
                <p className="text-xs text-gray-300 truncate">{appSettings.appTagline || 'Pro Enterprise'}</p>
              </div>
            )}
            {/* Close button for mobile */}
            <button 
              className="md:hidden ml-auto p-2 hover:bg-white/10 rounded-lg"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icons.Close />
            </button>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: 'dashboard', icon: Icons.Dashboard, label: 'Tableau de bord' },
            { id: 'tenants', icon: Icons.Tenants, label: 'Organisations' },
            { id: 'diplomas', icon: Icons.Diplomas, label: 'Diplômes' },
            { id: 'signatories', icon: Icons.Signatory, label: 'Signataires' },
            { id: 'classLevels', icon: Icons.ClassLevel, label: 'Classes' },
            { id: 'academicYears', icon: Icons.AcademicYear, label: 'Années scolaires' },
            { id: 'users', icon: Icons.Users, label: 'Utilisateurs' },
            { id: 'verify', icon: Icons.Verify, label: 'Vérification' },
            { id: 'archives', icon: Icons.Archive, label: 'Archives' },
            { id: 'audit', icon: Icons.Audit, label: 'Journal d\'audit' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as View)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                view === item.id 
                  ? 'bg-white/20 shadow-lg' 
                  : 'hover:bg-white/10 active:scale-[0.98]'
              }`}
              title={!sidebarOpen && windowWidth >= 768 ? item.label : undefined}
            >
              <item.icon />
              <span className={`transition-all duration-200 ${sidebarOpen || windowWidth < 768 ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                {item.label}
              </span>
              {view === item.id && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#c9a227]" />
              )}
            </button>
          ))}
        </nav>
        
        <div className="p-4 border-t border-white/10">
          {/* Settings button */}
          <button
            onClick={() => setModal('settings')}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 mb-2 transition-colors"
          >
            <Icons.Settings />
            <span className={`transition-all duration-200 ${sidebarOpen || windowWidth < 768 ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
              Paramètres
            </span>
          </button>
          
          {/* Collapse button - desktop only */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden md:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 mb-2 transition-colors"
          >
            <span className={`text-sm transition-transform duration-300 ${sidebarOpen ? '' : 'rotate-180'}`}>
              «
            </span>
            <span className={`transition-all duration-200 ${sidebarOpen ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
              Réduire
            </span>
          </button>
          
          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-500/20 text-red-300 transition-colors group"
          >
            <Icons.Logout />
            <span className={`transition-all duration-200 ${sidebarOpen || windowWidth < 768 ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
              Déconnexion
            </span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-4 sticky top-0 z-30">
          <div className="flex items-center justify-between gap-4">
            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 -ml-2 text-gray-600 hover:text-[#1e3a5f] hover:bg-gray-100 rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Icons.Menu />
            </button>
            
            <div className="min-w-0 flex-1">
              <h2 className="text-lg md:text-xl font-bold text-[#1e3a5f] truncate">
                {view === 'dashboard' && 'Tableau de bord'}
                {view === 'tenants' && 'Gestion des Organisations'}
                {view === 'diplomas' && 'Gestion des Diplômes'}
                {view === 'signatories' && 'Gestion des Signataires'}
                {view === 'classLevels' && 'Gestion des Classes'}
                {view === 'academicYears' && 'Gestion des Années Scolaires'}
                {view === 'users' && 'Gestion des Utilisateurs'}
                {view === 'verify' && 'Vérification de Diplôme'}
                {view === 'archives' && 'Archives des Années Scolaires'}
                {view === 'audit' && 'Journal d\'Audit'}
              </h2>
              <p className="text-sm text-gray-500 hidden sm:block">
                Connecté en tant que {user.name} • {ROLE_LABELS[user.role] || user.role}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-4">
              <span className="text-sm text-gray-500 whitespace-nowrap">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
        </header>

        {/* Notification */}
        {notification && (
          <div className={`mx-4 md:mx-6 mt-4 p-4 rounded-lg flex items-center gap-3 animate-slide-down ${
            notification.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {notification.type === 'success' ? <Icons.Check /> : <Icons.Warning />}
            {notification.message}
          </div>
        )}

        {/* Content */}
        <div className="p-4 md:p-6">
          {/* Dashboard */}
          {view === 'dashboard' && stats && (
            <div className="space-y-6">
              {/* Stats cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icons.Users />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Utilisateurs</p>
                      <p className="text-2xl font-bold">{stats.users.total} <span className="text-sm font-normal text-gray-400">/ {stats.users.max}</span></p>
                    </div>
                  </div>
                  <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(stats.users.percentage, 100)}%` }}></div>
                  </div>
                </div>
                
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icons.Diplomas />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Diplômes</p>
                      <p className="text-2xl font-bold">{stats.diplomas.total} <span className="text-sm font-normal text-gray-400">/ {stats.diplomas.max}</span></p>
                    </div>
                  </div>
                  <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(stats.diplomas.percentage, 100)}%` }}></div>
                  </div>
                </div>
                
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icons.Seal />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Scellés</p>
                      <p className="text-2xl font-bold">{stats.diplomas.sealed}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-gray-500">{stats.diplomas.byStatus.SIGNED || 0} signés • {stats.diplomas.byStatus.PUBLISHED || 0} publiés</p>
                </div>
                
                <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Icons.Verify />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Vérifications</p>
                      <p className="text-2xl font-bold">{stats.verifications.total}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-gray-500">Total des vérifications</p>
                </div>
              </div>

              {/* By degree type */}
              <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
                <h3 className="font-semibold text-lg mb-4">Diplômes par type</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(stats.diplomas.byDegree || {}).map(([type, count]) => (
                    <div key={type} className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-500">{type}</p>
                      <p className="text-xl font-bold">{count as number}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tenants */}
          {view === 'tenants' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <p className="text-gray-500">{filteredTenants.length} organisation(s)</p>
                  {/* Search */}
                  <div className="relative">
                    <Icons.Search />
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={tenantSearch}
                      onChange={(e) => setTenantSearch(e.target.value)}
                      className="pl-9 pr-4 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
                    />
                  </div>
                </div>
                <button
                  onClick={() => {
                    setEditingItem(null)
                    setTenantForm({
                      name: '', slug: '', type: 'UNIVERSITY', description: '',
                      contactEmail: '', legalStatus: 'PUBLIC', parentId: '',
                      maxUsers: 100, maxDiplomas: 5000, storageQuotaMb: 5000,
                    })
                    setModal('tenant')
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.98]"
                >
                  <Icons.Plus /> <span className="hidden sm:inline">Nouvelle organisation</span>
                  <span className="sm:hidden">Nouveau</span>
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="bg-gray-50">
                      <tr>
                        {tenantColumns.filter(c => c.visible).map((col) => (
                          <th 
                            key={col.key} 
                            className={`text-left px-4 md:px-6 py-3 text-sm font-medium text-gray-500 ${col.sortable ? 'cursor-pointer hover:bg-gray-100 select-none' : ''}`}
                            onClick={() => col.sortable && handleSort('tenant', col.key)}
                          >
                            <div className="flex items-center gap-2">
                              {col.label}
                              {col.sortable && (
                                <span className="text-gray-400">
                                  {tenantSort.key === col.key ? (
                                    tenantSort.direction === 'asc' ? <Icons.SortAsc /> : <Icons.SortDesc />
                                  ) : (
                                    <Icons.Sort />
                                  )}
                                </span>
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {paginatedTenants.length === 0 ? (
                        <tr>
                          <td colSpan={tenantColumns.filter(c => c.visible).length} className="px-6 py-12 text-center">
                            <div className="flex flex-col items-center gap-3 text-gray-400">
                              <Icons.Empty />
                              <p>Aucune organisation trouvée</p>
                            </div>
                          </td>
                        </tr>
                      ) : paginatedTenants.map((tenant) => (
                        <tr key={tenant.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 md:px-6 py-4">
                            <div>
                              <p className="font-medium">{tenant.name}</p>
                              <p className="text-sm text-gray-500">{tenant.contactEmail}</p>
                            </div>
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                              {TENANT_TYPE_LABELS[tenant.type] || tenant.type}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                              tenant.status === 'ACTIVE' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {tenant.status === 'ACTIVE' ? 'Actif' : 'Inactif'}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-4 text-gray-500">
                            <span className="font-medium">{tenant._count?.diplomas || 0}</span>
                            <span className="text-gray-400"> / {tenant.maxDiplomas}</span>
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  setEditingItem(tenant)
                                  setTenantForm({
                                    name: tenant.name,
                                    slug: tenant.slug,
                                    type: tenant.type,
                                    description: tenant.description || '',
                                    contactEmail: tenant.contactEmail,
                                    legalStatus: tenant.legalStatus,
                                    parentId: tenant.parentId || '',
                                    maxUsers: tenant.maxUsers,
                                    maxDiplomas: tenant.maxDiplomas,
                                    storageQuotaMb: tenant.storageQuotaMb,
                                  })
                                  setModal('tenant')
                                }}
                                className="p-2 text-gray-400 hover:text-[#1e3a5f] hover:bg-gray-100 rounded-lg transition-colors"
                                title="Modifier"
                              >
                                <Icons.Edit />
                              </button>
                              <button
                                onClick={() => handleDeleteTenant(tenant.id)}
                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Supprimer"
                              >
                                <Icons.Delete />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination */}
                {filteredTenants.length > tenantPagination.pageSize && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 md:px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span>Afficher</span>
                      <select
                        value={tenantPagination.pageSize}
                        onChange={(e) => setTenantPagination(prev => ({ ...prev, pageSize: Number(e.target.value), page: 1 }))}
                        className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e3a5f]"
                      >
                        {PAGE_SIZE_OPTIONS.map(size => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                      <span>sur {filteredTenants.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTenantPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                        disabled={tenantPagination.page === 1}
                        className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Icons.ChevronLeft />
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(getTotalPages(filteredTenants.length, tenantPagination.pageSize), 5) }, (_, i) => {
                          let pageNum: number
                          const totalPages = getTotalPages(filteredTenants.length, tenantPagination.pageSize)
                          if (totalPages <= 5) {
                            pageNum = i + 1
                          } else if (tenantPagination.page <= 3) {
                            pageNum = i + 1
                          } else if (tenantPagination.page >= totalPages - 2) {
                            pageNum = totalPages - 4 + i
                          } else {
                            pageNum = tenantPagination.page - 2 + i
                          }
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setTenantPagination(prev => ({ ...prev, page: pageNum }))}
                              className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                                tenantPagination.page === pageNum
                                  ? 'bg-[#1e3a5f] text-white'
                                  : 'hover:bg-gray-100 text-gray-600'
                              }`}
                            >
                              {pageNum}
                            </button>
                          )
                        })}
                      </div>
                      <button
                        onClick={() => setTenantPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                        disabled={tenantPagination.page >= getTotalPages(filteredTenants.length, tenantPagination.pageSize)}
                        className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Icons.ChevronRight />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Signatories */}
          {view === 'signatories' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-gray-500">{signatories.length} signataire(s)</p>
                <button
                  onClick={() => {
                    setEditingItem(null)
                    setSignatoryForm({
                      name: '', title: '', firstName: '', lastName: '',
                      canSignBatch: true, requirePassword: false,
                    })
                    setModal('signatory')
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-colors"
                >
                  <Icons.Plus /> Nouveau signataire
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Nom</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Titre</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Compte</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Statut</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Images</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Signatures</th>
                      <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {signatories.map((signatory) => (
                      <tr key={signatory.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#1e3a5f]/10 flex items-center justify-center text-[#1e3a5f] font-medium">
                              {(signatory.user?.name || 'S').charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium">{signatory.user?.name || 'Utilisateur inconnu'}</p>
                              {signatory.user?.email && (
                                <p className="text-xs text-gray-500">{signatory.user.email}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 text-xs rounded-full bg-[#c9a227]/10 text-[#c9a227]">
                            {signatory.title}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {signatory.user ? (
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-[#1e3a5f]">{signatory.user.email}</span>
                              <span className="text-xs text-gray-500">{signatory.user.isActive ? 'Actif' : 'Inactif'}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-red-400">Compte requis</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className={`px-2 py-0.5 text-xs rounded-full w-fit ${signatory.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                              {signatory.isActive ? 'Actif' : 'Inactif'}
                            </span>
                            {signatory.canSignBatch && (
                              <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800 w-fit">
                                Lot
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {/* Signature indicator */}
                            {signatory.signatureImage ? (
                              <div className="flex items-center gap-1">
                                <div className="w-8 h-8 rounded bg-green-50 border border-green-200 overflow-hidden">
                                  <img src={signatory.signatureImage} alt="Signature" className="w-full h-full object-contain" />
                                </div>
                                <Icons.Check />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 opacity-50">
                                <div className="w-8 h-8 rounded bg-red-50 border border-red-200 flex items-center justify-center text-red-400">
                                  <Icons.Pen />
                                </div>
                                <Icons.X />
                              </div>
                            )}
                            {/* Stamp/Seal indicator */}
                            {signatory.stampImage || signatory.sealImage ? (
                              <div className="flex items-center gap-1">
                                <div className="w-8 h-8 rounded bg-green-50 border border-green-200 overflow-hidden">
                                  <img src={signatory.stampImage || signatory.sealImage} alt="Sceau" className="w-full h-full object-contain" />
                                </div>
                                <Icons.Check />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 opacity-50">
                                <div className="w-8 h-8 rounded bg-red-50 border border-red-200 flex items-center justify-center text-red-400">
                                  <Icons.Seal />
                                </div>
                                <Icons.X />
                              </div>
                            )}
                          </div>
                          {/* Warning if cannot sign */}
                          {(!signatory.signatureImage || (!signatory.stampImage && !signatory.sealImage)) && signatory.isActive && (
                            <p className="text-xs text-red-600 mt-1">
                              ⚠️ Importation requise
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-medium">{signatory.signedCount || signatory._count?.signatures || 0}</span>
                          <span className="text-gray-400 text-sm"> signée(s)</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {signatory.user && (
                              <button
                                onClick={() => handleRegenerateSignatoryPassword(signatory.id)}
                                className="p-2 text-gray-400 hover:text-yellow-600"
                                title="Régénérer le mot de passe"
                              >
                                <Icons.Key />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingItem(signatory)
                                setSignatoryForm({
                                  userId: signatory.userId,
                                  title: signatory.title,
                                  canSignBatch: signatory.canSignBatch,
                                  requirePassword: signatory.requirePassword,
                                })
                                setModal('signatory')
                              }}
                              className="p-2 text-gray-400 hover:text-[#1e3a5f]"
                              title="Modifier"
                            >
                              <Icons.Edit />
                            </button>
                            <button
                              onClick={() => handleDeleteSignatory(signatory.id)}
                              className="p-2 text-gray-400 hover:text-red-500"
                              title="Supprimer"
                            >
                              <Icons.Delete />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

         // Dans src/app/page.tsx, remplacer la section des diplômes par ce code mis à jour

// ==================================================
// 1. Mettre à jour l'interface dans le fichier types
// (à placer dans src/types/index.ts)
// ==================================================

export interface DiplomaFormData {
  // Informations étudiant
  studentMatricule: string;
  studentName: string;
  studentFirstName?: string | null;
  studentLastName?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  nationality?: string | null;

  // Notes – Licence
  noteL1?: number | null;
  noteL2?: number | null;
  noteL3?: number | null;
  // Notes – Master
  noteM1?: number | null;
  noteM2?: number | null;
  // Notes – Doctorat
  noteD1?: number | null;
  noteD2?: number | null;
  noteD3?: number | null;
  // Résultat global
  average?: number | null;

  // Mentions et année d'entrée
  mention?: string | null;
  entryMention?: string | null;
  entryYear?: number | null;

  // Informations du diplôme
  degreeType: string;
  degreeTypeOther?: string | null;
  fieldOfStudy: string;
  specialization?: string | null;
  option?: string | null;
  establishment?: string | null;
  establishmentOther?: string | null;
  graduationDate?: string | null;
  session?: string | null;

  // Champs complémentaires
  gpa?: number | null;
  credits?: number | null;
  observations?: string | null;

  // Contexte académique
  academicYearId?: string | null;
  classLevelId?: string | null;

  // Notes internes
  notes?: string | null;

  // Champs pour la signature (non persistés directement)
  requiredSignatures?: number;
  selectedSignatoryIds?: string[];
}

// ==================================================
// 2. Dans le composant Home, mettre à jour le state
// ==================================================

const [diplomaForm, setDiplomaForm] = useState<DiplomaFormData & { requiredSignatures?: number; selectedSignatoryIds?: string[] }>({
  studentMatricule: '',
  studentName: '',
  studentFirstName: '',
  studentLastName: '',
  gender: '',
  dateOfBirth: '',
  placeOfBirth: '',
  nationality: 'Camerounaise',
  noteL1: undefined,
  noteL2: undefined,
  noteL3: undefined,
  noteM1: undefined,
  noteM2: undefined,
  noteD1: undefined,
  noteD2: undefined,
  noteD3: undefined,
  average: undefined,
  mention: '',
  entryMention: '',
  entryYear: undefined,
  degreeType: 'Licence',
  degreeTypeOther: '',
  fieldOfStudy: '',
  specialization: '',
  option: '',
  establishment: '',
  establishmentOther: '',
  graduationDate: '',
  session: '',
  gpa: undefined,
  credits: undefined,
  observations: '',
  academicYearId: null,
  classLevelId: null,
  notes: '',
  requiredSignatures: 2,
  selectedSignatoryIds: [],
});

// ==================================================
// 3. Fonction resetDiplomaForm
// ==================================================

const resetDiplomaForm = () => {
  setDiplomaForm({
    studentMatricule: '',
    studentName: '',
    studentFirstName: '',
    studentLastName: '',
    gender: '',
    dateOfBirth: '',
    placeOfBirth: '',
    nationality: 'Camerounaise',
    noteL1: undefined,
    noteL2: undefined,
    noteL3: undefined,
    noteM1: undefined,
    noteM2: undefined,
    noteD1: undefined,
    noteD2: undefined,
    noteD3: undefined,
    average: undefined,
    mention: '',
    entryMention: '',
    entryYear: undefined,
    degreeType: 'Licence',
    degreeTypeOther: '',
    fieldOfStudy: '',
    specialization: '',
    option: '',
    establishment: '',
    establishmentOther: '',
    graduationDate: '',
    session: '',
    gpa: undefined,
    credits: undefined,
    observations: '',
    academicYearId: null,
    classLevelId: null,
    notes: '',
    requiredSignatures: 2,
    selectedSignatoryIds: [],
  });
};

// ==================================================
// 4. Modifier le JSX du formulaire (modal diplôme)
// ==================================================

{modal === 'diploma' && (
  <>
    <div className="flex items-center justify-between p-6 border-b">
      <h3 className="text-lg font-semibold">{editingItem ? 'Modifier le diplôme' : 'Nouveau diplôme'}</h3>
      <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
        <Icons.Close />
      </button>
    </div>
    <form onSubmit={handleSaveDiploma} className="p-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Informations étudiant */}
        <div>
          <label className="block text-sm font-medium mb-1">Matricule *</label>
          <input
            type="text"
            value={diplomaForm.studentMatricule}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, studentMatricule: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            required
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Nom complet *</label>
          <input
            type="text"
            value={diplomaForm.studentName}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, studentName: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Prénom</label>
          <input
            type="text"
            value={diplomaForm.studentFirstName || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, studentFirstName: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Nom de famille</label>
          <input
            type="text"
            value={diplomaForm.studentLastName || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, studentLastName: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Genre</label>
          <select
            value={diplomaForm.gender || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, gender: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          >
            <option value="">-</option>
            <option value="M">Masculin</option>
            <option value="F">Féminin</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date de naissance</label>
          <input
            type="date"
            value={diplomaForm.dateOfBirth || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, dateOfBirth: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Lieu de naissance</label>
          <input
            type="text"
            value={diplomaForm.placeOfBirth || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, placeOfBirth: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Nationalité</label>
          <input
            type="text"
            value={diplomaForm.nationality || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, nationality: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>

        {/* Notes selon le cycle */}
        {diplomaForm.degreeType === 'Licence' && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Note L1</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteL1 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL1: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note L2</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteL2 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL2: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note L3</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteL3 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL3: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
          </>
        )}

        {diplomaForm.degreeType === 'Master' && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Note M1</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteM1 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteM1: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note M2</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteM2 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteM2: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
          </>
        )}

        {diplomaForm.degreeType === 'Doctorat' && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Note D1</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteD1 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD1: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note D2</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteD2 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD2: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Note D3</label>
              <input
                type="number"
                step="0.01"
                value={diplomaForm.noteD3 ?? ''}
                onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD3: e.target.value ? parseFloat(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
              />
            </div>
          </>
        )}

        {/* Moyenne */}
        <div>
          <label className="block text-sm font-medium mb-1">Moyenne</label>
          <input
            type="number"
            step="0.01"
            value={diplomaForm.average ?? ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, average: e.target.value ? parseFloat(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>

        {/* Mention et année d'entrée */}
        <div>
          <label className="block text-sm font-medium mb-1">Mention à l'entrée</label>
          <input
            type="text"
            value={diplomaForm.entryMention || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, entryMention: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Année d'entrée</label>
          <input
            type="number"
            value={diplomaForm.entryYear ?? ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, entryYear: e.target.value ? parseInt(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>

        {/* Informations du diplôme */}
        <div>
          <label className="block text-sm font-medium mb-1">Type de diplôme *</label>
          <select
            value={diplomaForm.degreeType}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, degreeType: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            required
          >
            <option value="Licence">Licence</option>
            <option value="Master">Master</option>
            <option value="Doctorat">Doctorat</option>
            <option value="Ingénieur">Ingénieur</option>
            <option value="Autre">Autre</option>
          </select>
        </div>
        {diplomaForm.degreeType === 'Autre' && (
          <div>
            <label className="block text-sm font-medium mb-1">Précisez le type</label>
            <input
              type="text"
              value={diplomaForm.degreeTypeOther || ''}
              onChange={(e) => setDiplomaForm({ ...diplomaForm, degreeTypeOther: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            />
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1">Filière *</label>
          <input
            type="text"
            value={diplomaForm.fieldOfStudy}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, fieldOfStudy: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Spécialité</label>
          <input
            type="text"
            value={diplomaForm.specialization || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, specialization: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Option</label>
          <input
            type="text"
            value={diplomaForm.option || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, option: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Établissement</label>
          <input
            type="text"
            value={diplomaForm.establishment || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, establishment: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Autre établissement</label>
          <input
            type="text"
            value={diplomaForm.establishmentOther || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, establishmentOther: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date du jury</label>
          <input
            type="date"
            value={diplomaForm.graduationDate || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, graduationDate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Session</label>
          <input
            type="text"
            value={diplomaForm.session || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, session: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Mention obtenue</label>
          <select
            value={diplomaForm.mention || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, mention: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          >
            <option value="">-</option>
            <option value="Passable">Passable</option>
            <option value="Assez Bien">Assez Bien</option>
            <option value="Bien">Bien</option>
            <option value="Très Bien">Très Bien</option>
            <option value="Excellent">Excellent</option>
          </select>
        </div>

        {/* Champs complémentaires */}
        <div>
          <label className="block text-sm font-medium mb-1">GPA</label>
          <input
            type="number"
            step="0.01"
            value={diplomaForm.gpa ?? ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, gpa: e.target.value ? parseFloat(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Crédits</label>
          <input
            type="number"
            value={diplomaForm.credits ?? ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, credits: e.target.value ? parseInt(e.target.value) : undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">Observations</label>
          <textarea
            value={diplomaForm.observations || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, observations: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
            rows={2}
          />
        </div>

        {/* Contexte académique */}
        <div>
          <label className="block text-sm font-medium mb-1">Année scolaire</label>
          <select
            value={diplomaForm.academicYearId || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, academicYearId: e.target.value || null })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          >
            <option value="">Sélectionner...</option>
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>{ay.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Classe / Niveau</label>
          <select
            value={diplomaForm.classLevelId || ''}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, classLevelId: e.target.value || null })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          >
            <option value="">Sélectionner...</option>
            {classLevels.map((cl) => (
              <option key={cl.id} value={cl.id}>{cl.name}</option>
            ))}
          </select>
        </div>

        {/* Signatures requises */}
        <div>
          <label className="block text-sm font-medium mb-1">Signatures requises</label>
          <input
            type="number"
            min="1"
            max="10"
            value={diplomaForm.requiredSignatures || 2}
            onChange={(e) => setDiplomaForm({ ...diplomaForm, requiredSignatures: parseInt(e.target.value) || 2 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
      </div>

      {/* Signataires sélectionnés */}
      <div className="mt-6 border-t pt-4">
        <label className="block text-sm font-medium mb-3">
          Signataires du diplôme
          <span className="text-gray-400 font-normal ml-2">
            ({diplomaForm.selectedSignatoryIds?.length || 0} sélectionné(s))
          </span>
        </label>
        {signatories.filter(s => s.isActive).length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            Aucun signataire actif. Veuillez d'abord créer des signataires.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
            {signatories.filter(s => s.isActive).map((signatory) => {
              const isSelected = diplomaForm.selectedSignatoryIds?.includes(signatory.id)
              const hasImages = signatory.signatureImage || signatory.stampImage || signatory.sealImage
              return (
                <label
                  key={signatory.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#1e3a5f] bg-[#1e3a5f]/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected || false}
                    onChange={(e) => {
                      const currentIds = diplomaForm.selectedSignatoryIds || []
                      if (e.target.checked) {
                        setDiplomaForm({
                          ...diplomaForm,
                          selectedSignatoryIds: [...currentIds, signatory.id]
                        })
                      } else {
                        setDiplomaForm({
                          ...diplomaForm,
                          selectedSignatoryIds: currentIds.filter(id => id !== signatory.id)
                        })
                      }
                    }}
                    className="w-4 h-4 text-[#1e3a5f] rounded focus:ring-[#1e3a5f]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{signatory.user?.name || 'Utilisateur inconnu'}</p>
                    <p className="text-xs text-gray-500 truncate">{signatory.title}</p>
                  </div>
                  {hasImages && (
                    <div className="flex gap-1">
                      {signatory.signatureImage && (
                        <div className="w-6 h-6 rounded bg-green-100 flex items-center justify-center" title="Signature importée">
                          <span className="text-green-600 text-xs">✓</span>
                        </div>
                      )}
                      {signatory.stampImage && (
                        <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center" title="Sceau importé">
                          <span className="text-blue-600 text-xs">S</span>
                        </div>
                      )}
                    </div>
                  )}
                </label>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
          Annuler
        </button>
        <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
          {editingItem ? 'Modifier' : 'Créer'}
        </button>
      </div>
    </form>
  </>
)}
          {/* Users */}
          {view === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <p className="text-gray-500">{filteredUsers.length} utilisateur(s)</p>
                  {selectedUserIds.length > 0 && (
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                      {selectedUserIds.length} sélectionné(s)
                    </span>
                  )}
                  {/* Search */}
                  <div className="relative">
                    <Icons.Search />
                    <input
                      type="text"
                      placeholder="Rechercher..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-9 pr-4 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selectedUserIds.length > 0 && (
                    <button
                      onClick={() => handleExportCredentials(true)}
                      disabled={exportingCredentials}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50"
                    >
                      {exportingCredentials ? <Icons.Spinner /> : <Icons.Download />}
                      <span className="hidden sm:inline">Exporter PDF</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingItem(null)
                      setUserForm({ email: '', name: '', role: 'VIEWER', password: '' })
                      setModal('user')
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-all duration-200 shadow-sm hover:shadow-md active:scale-[0.98]"
                  >
                    <Icons.Plus /> <span className="hidden sm:inline">Nouvel utilisateur</span>
                    <span className="sm:hidden">Nouveau</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedUserIds.length === filteredUsers.length && filteredUsers.length > 0}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUserIds(filteredUsers.map(u => u.id))
                              } else {
                                setSelectedUserIds([])
                              }
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-[#1e3a5f] focus:ring-[#1e3a5f]"
                          />
                        </th>
                        {userColumns.filter(c => c.visible).map((col) => (
                          <th 
                            key={col.key} 
                            className={`text-left px-4 md:px-6 py-3 text-sm font-medium text-gray-500 ${col.sortable ? 'cursor-pointer hover:bg-gray-100 select-none' : ''}`}
                            onClick={() => col.sortable && handleSort('user', col.key)}
                          >
                            <div className="flex items-center gap-2">
                              {col.label}
                              {col.sortable && (
                                <span className="text-gray-400">
                                  {userSort.key === col.key ? (
                                    userSort.direction === 'asc' ? <Icons.SortAsc /> : <Icons.SortDesc />
                                  ) : (
                                    <Icons.Sort />
                                  )}
                                </span>
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {paginatedUsers.length === 0 ? (
                        <tr>
                          <td colSpan={userColumns.filter(c => c.visible).length + 1} className="px-6 py-12 text-center">
                            <div className="flex flex-col items-center gap-3 text-gray-400">
                              <Icons.Empty />
                              <p>Aucun utilisateur trouvé</p>
                            </div>
                          </td>
                        </tr>
                      ) : paginatedUsers.map((u) => (
                        <tr key={u.id} className={`hover:bg-gray-50 transition-colors ${selectedUserIds.includes(u.id) ? 'bg-blue-50' : ''}`}>
                          <td className="w-10 px-4 py-4">
                            <input
                              type="checkbox"
                              checked={selectedUserIds.includes(u.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedUserIds([...selectedUserIds, u.id])
                                } else {
                                  setSelectedUserIds(selectedUserIds.filter(id => id !== u.id))
                                }
                              }}
                              className="w-4 h-4 rounded border-gray-300 text-[#1e3a5f] focus:ring-[#1e3a5f]"
                            />
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#1e3a5f]/10 flex items-center justify-center text-[#1e3a5f] text-sm font-medium">
                                {u.name.charAt(0)}
                              </div>
                              <span className="font-medium">{u.name}</span>
                            </div>
                          </td>
                          <td className="px-4 md:px-6 py-4 text-gray-500 text-sm">{u.email}</td>
                          <td className="px-4 md:px-6 py-4">
                            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                              {ROLE_LABELS[u.role] || u.role}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${u.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                              {u.isActive ? 'Actif' : 'Inactif'}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleRegeneratePassword(u.id)}
                                className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Régénérer le mot de passe"
                              >
                                <Icons.Key />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingItem(u)
                                  setUserForm({
                                    name: u.name,
                                    email: u.email,
                                    role: u.role,
                                    password: '',
                                  })
                                  setModal('user')
                                }}
                                className="p-2 text-gray-400 hover:text-[#1e3a5f] hover:bg-gray-100 rounded-lg transition-colors"
                                title="Modifier"
                              >
                                <Icons.Edit />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Supprimer"
                              >
                                <Icons.Delete />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination */}
                {filteredUsers.length > userPagination.pageSize && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 md:px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span>Afficher</span>
                      <select
                        value={userPagination.pageSize}
                        onChange={(e) => setUserPagination(prev => ({ ...prev, pageSize: Number(e.target.value), page: 1 }))}
                        className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e3a5f]"
                      >
                        {PAGE_SIZE_OPTIONS.map(size => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                      <span>sur {filteredUsers.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setUserPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                        disabled={userPagination.page === 1}
                        className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Icons.ChevronLeft />
                      </button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(getTotalPages(filteredUsers.length, userPagination.pageSize), 5) }, (_, i) => {
                          let pageNum: number
                          const totalPages = getTotalPages(filteredUsers.length, userPagination.pageSize)
                          if (totalPages <= 5) pageNum = i + 1
                          else if (userPagination.page <= 3) pageNum = i + 1
                          else if (userPagination.page >= totalPages - 2) pageNum = totalPages - 4 + i
                          else pageNum = userPagination.page - 2 + i
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setUserPagination(prev => ({ ...prev, page: pageNum }))}
                              className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                                userPagination.page === pageNum ? 'bg-[#1e3a5f] text-white' : 'hover:bg-gray-100 text-gray-600'
                              }`}
                            >
                              {pageNum}
                            </button>
                          )
                        })}
                      </div>
                      <button
                        onClick={() => setUserPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                        disabled={userPagination.page >= getTotalPages(filteredUsers.length, userPagination.pageSize)}
                        className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Icons.ChevronRight />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Verify */}
          {view === 'verify' && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Search Card */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 md:p-8 shadow-sm">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8a] mb-4 shadow-lg">
                    <Icons.Verify />
                  </div>
                  <h3 className="text-xl font-semibold text-[#1e3a5f]">Vérification de Diplôme</h3>
                  <p className="text-gray-500 text-sm mt-1">Entrez le code de vérification ou le hash de scellement</p>
                </div>
                
                <div className="space-y-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleVerifyDiploma()}
                      placeholder="Ex: DIP-2024-XXXXX ou hash SHA-256..."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent text-center font-mono text-sm"
                    />
                  </div>
                  <button 
                    onClick={handleVerifyDiploma}
                    disabled={verifying || !verifyCode}
                    className="w-full py-3 bg-gradient-to-r from-[#1e3a5f] to-[#2d5a8a] text-white rounded-lg hover:from-[#2d5a8a] hover:to-[#1e3a5f] transition-all font-medium shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {verifying ? (
                      <>
                        <Icons.Spinner />
                        Vérification en cours...
                      </>
                    ) : (
                      <>
                        <Icons.Verify />
                        Vérifier l'authenticité
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Verification Result */}
              {verifyResult && (
                <div className={`bg-white rounded-xl border-2 shadow-lg overflow-hidden ${
                  verifyResult.verified 
                    ? 'border-green-500' 
                    : 'border-red-400'
                }`}>
                  {/* Result Header */}
                  <div className={`p-4 ${verifyResult.verified ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        verifyResult.verified ? 'bg-green-500' : 'bg-red-500'
                      }`}>
                        {verifyResult.verified ? (
                          <Icons.Check />
                        ) : (
                          <Icons.Warning />
                        )}
                      </div>
                      <div>
                        <h4 className={`font-semibold ${verifyResult.verified ? 'text-green-800' : 'text-red-800'}`}>
                          {verifyResult.verified ? 'Diplôme Authentique' : 'Diplôme Non Valide'}
                        </h4>
                        <p className={`text-sm ${verifyResult.verified ? 'text-green-600' : 'text-red-600'}`}>
                          {verifyResult.message}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Diploma Details */}
                  {verifyResult.diploma && (
                    <div className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Student Info */}
                        <div className="space-y-4">
                          <h5 className="font-semibold text-gray-700 border-b pb-2">Informations Étudiant</h5>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-gray-500 text-sm">Matricule:</span>
                              <span className="font-mono font-medium">{verifyResult.diploma.studentMatricule}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500 text-sm">Nom complet:</span>
                              <span className="font-medium">{verifyResult.diploma.studentName}</span>
                            </div>
                            {verifyResult.diploma.dateOfBirth && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Date de naissance:</span>
                                <span>{new Date(verifyResult.diploma.dateOfBirth).toLocaleDateString('fr-FR')}</span>
                              </div>
                            )}
                            {verifyResult.diploma.nationality && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Nationalité:</span>
                                <span>{verifyResult.diploma.nationality}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Diploma Info */}
                        <div className="space-y-4">
                          <h5 className="font-semibold text-gray-700 border-b pb-2">Informations Diplôme</h5>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-gray-500 text-sm">Type:</span>
                              <span className="font-medium">{verifyResult.diploma.degreeType}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500 text-sm">Filière:</span>
                              <span>{verifyResult.diploma.fieldOfStudy}</span>
                            </div>
                            {verifyResult.diploma.specialization && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Spécialisation:</span>
                                <span>{verifyResult.diploma.specialization}</span>
                              </div>
                            )}
                            {verifyResult.diploma.mention && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Mention:</span>
                                <span className="font-medium text-green-700">{verifyResult.diploma.mention}</span>
                              </div>
                            )}
                            {verifyResult.diploma.graduationDate && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Date de délivrance:</span>
                                <span>{new Date(verifyResult.diploma.graduationDate).toLocaleDateString('fr-FR')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Institution Info */}
                      {verifyResult.diploma.institution && (
                        <div className="mt-6 pt-4 border-t">
                          <h5 className="font-semibold text-gray-700 border-b pb-2 mb-4">Institution</h5>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex justify-between">
                              <span className="text-gray-500 text-sm">Nom:</span>
                              <span className="font-medium">{verifyResult.diploma.institution.name}</span>
                            </div>
                            {verifyResult.diploma.institution.city && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Ville:</span>
                                <span>{verifyResult.diploma.institution.city}</span>
                              </div>
                            )}
                            {verifyResult.diploma.institution.legalStatus && (
                              <div className="flex justify-between">
                                <span className="text-gray-500 text-sm">Statut:</span>
                                <span>{verifyResult.diploma.institution.legalStatus === 'PUBLIC' ? 'Public' : 'Privé'}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Security Info */}
                      <div className="mt-6 pt-4 border-t bg-gray-50 -mx-6 -mb-6 px-6 py-4 rounded-b-lg">
                        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-2">
                            <Icons.Seal />
                            <span>Scellé le: {verifyResult.diploma.sealedAt ? new Date(verifyResult.diploma.sealedAt).toLocaleString('fr-FR') : 'N/A'}</span>
                          </div>
                          {verifyResult.diploma.sealHash && (
                            <div className="flex items-center gap-2">
                              <span className="font-mono">Hash: {verifyResult.diploma.sealHash.substring(0, 16)}...</span>
                            </div>
                          )}
                          {verifyResult.diploma.verificationCode && (
                            <div className="flex items-center gap-2 bg-blue-100 px-2 py-1 rounded">
                              <span className="text-blue-800">Code: {verifyResult.diploma.verificationCode}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Help Card */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h5 className="font-medium text-blue-800 mb-2">Où trouver le code de vérification ?</h5>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Le code de vérification figure sur le diplôme original (format: DIP-XXXX-XXXXX)</li>
                  <li>• Le hash SHA-256 est disponible dans le QR code du diplôme</li>
                  <li>• Vous pouvez aussi utiliser le matricule de l'étudiant</li>
                </ul>
              </div>
            </div>
          )}

          {/* Audit */}
          {view === 'audit' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date</th>
                        <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Action</th>
                        <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Utilisateur</th>
                        <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Détails</th>
                        <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {new Date(log.createdAt).toLocaleString('fr-FR')}
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                              {log.action}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            {log.user?.name || 'Système'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {log.entityType} {log.entityId?.substring(0, 8)}...
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 text-xs rounded-full ${log.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {log.success ? 'Succès' : 'Échec'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Class Levels */}
          {view === 'classLevels' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-gray-500">{classLevels.length} classe(s)</p>
                <button
                  onClick={() => {
                    setEditingItem(null)
                    setClassLevelForm({ name: '', code: '', level: 1, cycle: '', isActive: true, tenantId: '' })
                    setModal('classLevel')
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-colors"
                >
                  <Icons.Plus /> Nouvelle classe
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Nom</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Faculté / Organisme</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Code</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Niveau</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Cycle</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Diplômes</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Statut</th>
                      <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {classLevels.map((cl) => (
                      <tr key={cl.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium">{cl.name}</td>
                        <td className="px-6 py-4">
                          {cl.tenant ? (
                            <span className="inline-flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-[#1e3a5f]"></span>
                              {cl.tenant.name}
                            </span>
                          ) : (
                            <span className="text-gray-400">Non assigné</span>
                          )}
                        </td>
                        <td className="px-6 py-4">{cl.code || '-'}</td>
                        <td className="px-6 py-4">{cl.level}</td>
                        <td className="px-6 py-4">{cl.cycle || '-'}</td>
                        <td className="px-6 py-4">{cl._count?.diplomas || 0}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs ${cl.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {cl.isActive ? 'Actif' : 'Inactif'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingItem(cl)
                                setClassLevelForm({
                                  name: cl.name,
                                  code: cl.code || '',
                                  level: cl.level,
                                  cycle: cl.cycle || '',
                                  isActive: cl.isActive,
                                  tenantId: cl.tenantId || ''
                                })
                                setModal('classLevel')
                              }}
                              className="p-1 hover:bg-gray-100 rounded"
                            >
                              <Icons.Edit />
                            </button>
                            <button
                              onClick={() => handleDeleteClassLevel(cl.id)}
                              className="p-1 hover:bg-red-50 text-red-600 rounded"
                            >
                              <Icons.Delete />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {classLevels.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    Aucune classe configurée. Créez des classes pour organiser vos diplômes.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Academic Years */}
          {view === 'academicYears' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-gray-500">{academicYears.length} année(s) scolaire(s)</p>
                <button
                  onClick={() => {
                    setEditingItem(null)
                    setAcademicYearForm({ name: '', startDate: '', endDate: '', isCurrent: false })
                    setModal('academicYear')
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-colors"
                >
                  <Icons.Plus /> Nouvelle année scolaire
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Nom</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date début</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date fin</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Diplômes</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Statut</th>
                      <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {academicYears.map((ay) => (
                      <tr key={ay.id} className={`hover:bg-gray-50 ${ay.isArchived ? 'bg-gray-50' : ''}`}>
                        <td className="px-6 py-4 font-medium">{ay.name}</td>
                        <td className="px-6 py-4">{new Date(ay.startDate).toLocaleDateString('fr-FR')}</td>
                        <td className="px-6 py-4">{new Date(ay.endDate).toLocaleDateString('fr-FR')}</td>
                        <td className="px-6 py-4">{ay._count?.diplomas || 0}</td>
                        <td className="px-6 py-4">
                          <div className="flex gap-1 flex-wrap">
                            {ay.isCurrent && (
                              <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                                En cours
                              </span>
                            )}
                            {ay.isArchived ? (
                              <span className="px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                                Archivé
                              </span>
                            ) : ay.isActive ? (
                              <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                                Actif
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                                Inactif
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {!ay.isArchived && (ay._count?.diplomas || 0) > 0 && (
                              <button
                                onClick={() => {
                                  setArchiveToProcess(ay)
                                  setModal('archive')
                                }}
                                className="p-1 hover:bg-purple-50 text-purple-600 rounded"
                                title="Archiver cette année"
                              >
                                <Icons.Archive />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingItem(ay)
                                setAcademicYearForm({
                                  name: ay.name,
                                  startDate: new Date(ay.startDate).toISOString().split('T')[0],
                                  endDate: new Date(ay.endDate).toISOString().split('T')[0],
                                  isCurrent: ay.isCurrent
                                })
                                setModal('academicYear')
                              }}
                              className="p-1 hover:bg-gray-100 rounded"
                              disabled={ay.isArchived}
                            >
                              <Icons.Edit />
                            </button>
                            <button
                              onClick={() => handleDeleteAcademicYear(ay.id)}
                              className="p-1 hover:bg-red-50 text-red-600 rounded"
                              disabled={ay.isArchived}
                            >
                              <Icons.Delete />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {academicYears.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    Aucune année scolaire configurée. Créez des années scolaires pour organiser vos diplômes.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Archives */}
          {view === 'archives' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-gray-500">{archives.length} archive(s)</p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Année scolaire</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Organisation</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Diplômes</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Signés</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Taille</th>
                      <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Date archive</th>
                      <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {archives.map((archive) => (
                      <tr key={archive.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium">{archive.yearName}</td>
                        <td className="px-6 py-4">{archive.tenant?.name || '-'}</td>
                        <td className="px-6 py-4">
                          <span className="font-medium">{archive.diplomaCount}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-green-600">{archive.signedCount}</span> / {archive.diplomaCount}
                        </td>
                        <td className="px-6 py-4">{archive.archiveSizeKb ? `${archive.archiveSizeKb} KB` : '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(archive.archivedAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleExportArchive(archive.id)}
                            className="flex items-center gap-1 px-3 py-1 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] text-sm"
                          >
                            <Icons.Download /> Exporter JSON
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {archives.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    Aucune archive. Archivez des années scolaires pour les retrouver ici.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modals */}
        {modal !== 'none' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              
              {/* Tenant Modal */}
              {modal === 'tenant' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier l\'organisation' : 'Nouvelle organisation'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveTenant} className="p-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1">Nom *</label>
                        <input
                          type="text"
                          value={tenantForm.name}
                          onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1">Slug *</label>
                        <input
                          type="text"
                          value={tenantForm.slug}
                          onChange={(e) => setTenantForm({ ...tenantForm, slug: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Type *</label>
                        <select
                          value={tenantForm.type}
                          onChange={(e) => setTenantForm({ ...tenantForm, type: e.target.value as any })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        >
                          <option value="MAIN">Ministère</option>
                          <option value="UNIVERSITY">Université</option>
                          <option value="FACULTY">Faculté</option>
                          <option value="DEPARTMENT">Département</option>
                          <option value="INSTITUTION">Institution</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Statut juridique</label>
                        <select
                          value={tenantForm.legalStatus}
                          onChange={(e) => setTenantForm({ ...tenantForm, legalStatus: e.target.value as any })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        >
                          <option value="PUBLIC">Public</option>
                          <option value="PRIVATE_IPES">Privé (IPES)</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1">Email de contact *</label>
                        <input
                          type="email"
                          value={tenantForm.contactEmail}
                          onChange={(e) => setTenantForm({ ...tenantForm, contactEmail: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Max utilisateurs</label>
                        <input
                          type="number"
                          value={tenantForm.maxUsers}
                          onChange={(e) => setTenantForm({ ...tenantForm, maxUsers: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Max diplômes</label>
                        <input
                          type="number"
                          value={tenantForm.maxDiplomas}
                          onChange={(e) => setTenantForm({ ...tenantForm, maxDiplomas: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Diploma Modal */}
              {modal === 'diploma' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier le diplôme' : 'Nouveau diplôme'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveDiploma} className="p-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {/* Student info */}
                      <div>
                        <label className="block text-sm font-medium mb-1">Matricule *</label>
                        <input
                          type="text"
                          value={diplomaForm.studentMatricule}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, studentMatricule: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1">Nom complet *</label>
                        <input
                          type="text"
                          value={diplomaForm.studentName}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, studentName: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Genre</label>
                        <select
                          value={diplomaForm.gender || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, gender: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        >
                          <option value="">-</option>
                          <option value="M">Masculin</option>
                          <option value="F">Féminin</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Date de naissance</label>
                        <input
                          type="date"
                          value={diplomaForm.dateOfBirth}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, dateOfBirth: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Lieu de naissance</label>
                        <input
                          type="text"
                          value={diplomaForm.placeOfBirth || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, placeOfBirth: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      
                      {/* Notes */}
                      <div>
                        <label className="block text-sm font-medium mb-1">Note L1</label>
                        <input
                          type="number"
                          step="0.01"
                          value={diplomaForm.noteL1 ?? ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL1: e.target.value ? parseFloat(e.target.value) : undefined })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Note L2</label>
                        <input
                          type="number"
                          step="0.01"
                          value={diplomaForm.noteL2 ?? ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL2: e.target.value ? parseFloat(e.target.value) : undefined })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Note L3</label>
                        <input
                          type="number"
                          step="0.01"
                          value={diplomaForm.noteL3 ?? ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL3: e.target.value ? parseFloat(e.target.value) : undefined })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Moyenne</label>
                        <input
                          type="number"
                          step="0.01"
                          value={diplomaForm.average ?? ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, average: e.target.value ? parseFloat(e.target.value) : undefined })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      
                      {/* Diploma info */}
                      <div>
                        <label className="block text-sm font-medium mb-1">Type de diplôme *</label>
                        <select
                          value={diplomaForm.degreeType}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, degreeType: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        >
                          <option value="Licence">Licence</option>
                          <option value="Master">Master</option>
                          <option value="Doctorat">Doctorat</option>
                          <option value="Ingénieur">Ingénieur</option>
                          <option value="Autre">Autre</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Filière *</label>
                        <input
                          type="text"
                          value={diplomaForm.fieldOfStudy}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, fieldOfStudy: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Spécialité</label>
                        <input
                          type="text"
                          value={diplomaForm.specialization || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, specialization: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Option</label>
                        <input
                          type="text"
                          value={diplomaForm.option || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, option: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Établissement</label>
                        <input
                          type="text"
                          value={diplomaForm.establishment || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, establishment: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Date du jury</label>
                        <input
                          type="date"
                          value={diplomaForm.graduationDate}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, graduationDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Session</label>
                        <input
                          type="text"
                          value={diplomaForm.session || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, session: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Mention</label>
                        <select
                          value={diplomaForm.mention || ''}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, mention: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        >
                          <option value="">-</option>
                          <option value="Passable">Passable</option>
                          <option value="Assez Bien">Assez Bien</option>
                          <option value="Bien">Bien</option>
                          <option value="Très Bien">Très Bien</option>
                          <option value="Excellent">Excellent</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Signatures requises</label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={diplomaForm.requiredSignatures || 2}
                          onChange={(e) => setDiplomaForm({ ...diplomaForm, requiredSignatures: parseInt(e.target.value) || 2 })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        />
                      </div>
                    </div>

                    {/* Signataires sélectionnés */}
                    <div className="mt-6 border-t pt-4">
                      <label className="block text-sm font-medium mb-3">
                        Signataires du diplôme
                        <span className="text-gray-400 font-normal ml-2">
                          ({diplomaForm.selectedSignatoryIds?.length || 0} sélectionné(s))
                        </span>
                      </label>
                      {signatories.filter(s => s.isActive).length === 0 ? (
                        <p className="text-sm text-gray-500 italic">
                          Aucun signataire actif. Veuillez d'abord créer des signataires.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                          {signatories.filter(s => s.isActive).map((signatory) => {
                            const isSelected = diplomaForm.selectedSignatoryIds?.includes(signatory.id)
                            const hasImages = signatory.signatureImage || signatory.stampImage || signatory.sealImage
                            return (
                              <label
                                key={signatory.id}
                                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'border-[#1e3a5f] bg-[#1e3a5f]/5'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected || false}
                                  onChange={(e) => {
                                    const currentIds = diplomaForm.selectedSignatoryIds || []
                                    if (e.target.checked) {
                                      setDiplomaForm({
                                        ...diplomaForm,
                                        selectedSignatoryIds: [...currentIds, signatory.id]
                                      })
                                    } else {
                                      setDiplomaForm({
                                        ...diplomaForm,
                                        selectedSignatoryIds: currentIds.filter(id => id !== signatory.id)
                                      })
                                    }
                                  }}
                                  className="w-4 h-4 text-[#1e3a5f] rounded focus:ring-[#1e3a5f]"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{signatory.user?.name || 'Utilisateur inconnu'}</p>
                                  <p className="text-xs text-gray-500 truncate">{signatory.title}</p>
                                </div>
                                {hasImages && (
                                  <div className="flex gap-1">
                                    {signatory.signatureImage && (
                                      <div className="w-6 h-6 rounded bg-green-100 flex items-center justify-center" title="Signature importée">
                                        <span className="text-green-600 text-xs">✓</span>
                                      </div>
                                    )}
                                    {signatory.stampImage && (
                                      <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center" title="Sceau importé">
                                        <span className="text-blue-600 text-xs">S</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </label>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Import Modal - Multi-step Wizard */}
              {modal === 'import' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">Import de diplômes - Étape {importWizardStep}/3</h3>
                    <button onClick={() => {
                      setModal('none')
                      resetImport()
                    }} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  
                  {/* Progress Steps */}
                  <div className="px-6 py-3 bg-gray-50 border-b">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${importWizardStep >= 1 ? 'bg-[#1e3a5f] text-white' : 'bg-gray-200 text-gray-600'}`}>
                          1
                        </div>
                        <span className={`text-sm ${importWizardStep >= 1 ? 'text-[#1e3a5f] font-medium' : 'text-gray-500'}`}>Configuration</span>
                      </div>
                      <div className="flex-1 h-0.5 mx-4 bg-gray-200">
                        <div className={`h-full bg-[#1e3a5f] transition-all ${importWizardStep >= 2 ? 'w-full' : 'w-0'}`}></div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${importWizardStep >= 2 ? 'bg-[#1e3a5f] text-white' : 'bg-gray-200 text-gray-600'}`}>
                          2
                        </div>
                        <span className={`text-sm ${importWizardStep >= 2 ? 'text-[#1e3a5f] font-medium' : 'text-gray-500'}`}>Fichier</span>
                      </div>
                      <div className="flex-1 h-0.5 mx-4 bg-gray-200">
                        <div className={`h-full bg-[#1e3a5f] transition-all ${importWizardStep >= 3 ? 'w-full' : 'w-0'}`}></div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${importWizardStep >= 3 ? 'bg-[#1e3a5f] text-white' : 'bg-gray-200 text-gray-600'}`}>
                          3
                        </div>
                        <span className={`text-sm ${importWizardStep >= 3 ? 'text-[#1e3a5f] font-medium' : 'text-gray-500'}`}>Résultat</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Step 1: Configuration */}
                    {importWizardStep === 1 && (
                      <>
                        <div className="space-y-4">
                          {/* Tenant Selection - only for super admin */}
                          {user?.role === 'SUPER_ADMIN' && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Organisation *</label>
                              <select
                                value={importTenantId}
                                onChange={(e) => {
                                  const selectedTenantId = e.target.value
                                  setImportTenantId(selectedTenantId)
                                  setImportClassLevelId('')
                                  setImportAcademicYearId('')
                                  loadWizardData(selectedTenantId)
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                              >
                                <option value="">Sélectionner une organisation</option>
                                {tenants && tenants.length > 0 ? tenants.map((t) => (
                                  <option key={t.id} value={t.id}>{t.name}</option>
                                )) : null}
                              </select>
                              {(!tenants || tenants.length === 0) && (
                                <p className="text-sm text-amber-600 mt-1">Aucune organisation disponible</p>
                              )}
                            </div>
                          )}
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Classe</label>
                            <select
                              value={importClassLevelId}
                              onChange={(e) => setImportClassLevelId(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                              disabled={loadingWizardData}
                            >
                              <option value="">Sélectionner une classe (optionnel)</option>
                              {(user?.role === 'SUPER_ADMIN' ? importWizardClassLevels : classLevels)?.filter(cl => cl.isActive).length > 0 ? 
                                (user?.role === 'SUPER_ADMIN' ? importWizardClassLevels : classLevels).filter(cl => cl.isActive).map((cl) => (
                                  <option key={cl.id} value={cl.id}>{cl.name} {cl.code ? `(${cl.code})` : ''}</option>
                                )) : null
                              }
                            </select>
                            {loadingWizardData && <p className="text-sm text-gray-500 mt-1">Chargement...</p>}
                            {(!loadingWizardData && (user?.role === 'SUPER_ADMIN' ? importWizardClassLevels : classLevels)?.filter(cl => cl.isActive).length === 0) && (
                              <p className="text-sm text-gray-500 mt-1">Aucune classe configurée</p>
                            )}
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Année scolaire</label>
                            <select
                              value={importAcademicYearId}
                              onChange={(e) => setImportAcademicYearId(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                              disabled={loadingWizardData}
                            >
                              <option value="">Sélectionner une année scolaire (optionnel)</option>
                              {(user?.role === 'SUPER_ADMIN' ? importWizardAcademicYears : academicYears)?.filter(ay => ay.isActive).length > 0 ?
                                (user?.role === 'SUPER_ADMIN' ? importWizardAcademicYears : academicYears).filter(ay => ay.isActive).map((ay) => (
                                  <option key={ay.id} value={ay.id}>{ay.name} {ay.isCurrent ? '(En cours)' : ''}</option>
                                )) : null
                              }
                            </select>
                            {loadingWizardData && <p className="text-sm text-gray-500 mt-1">Chargement...</p>}
                            {(!loadingWizardData && (!importWizardAcademicYears || (user?.role === 'SUPER_ADMIN' ? importWizardAcademicYears : academicYears)?.filter(ay => ay.isActive).length === 0)) && (
                              <div className="flex items-center gap-2 mt-2">
                                <p className="text-sm text-amber-600">Aucune année scolaire configurée</p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAcademicYearForm({ name: '', startDate: '', endDate: '', isCurrent: false })
                                    setEditingItem(null)
                                    setPreviousModal('import')
                                    setModal('academicYear')
                                  }}
                                  className="text-sm text-[#1e3a5f] hover:underline font-medium"
                                >
                                  + Créer une année
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setModal('none')
                              resetImport()
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              // Validation pour SUPER_ADMIN: doit sélectionner un tenant
                              if (user?.role === 'SUPER_ADMIN' && !importTenantId) {
                                showNotification('error', 'Veuillez sélectionner une organisation')
                                return
                              }
                              setImportWizardStep(2)
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]"
                          >
                            Suivant <Icons.ChevronRight />
                          </button>
                        </div>
                      </>
                    )}

                    {/* Step 2: File Upload */}
                    {importWizardStep === 2 && (
                      <>
                        {/* Template download */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium text-blue-800">Télécharger le template</h4>
                              <p className="text-sm text-blue-600">Utilisez ce fichier comme modèle pour votre import</p>
                            </div>
                            <button
                              onClick={downloadTemplate}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                              <Icons.Download /> Template Excel
                            </button>
                          </div>
                        </div>

                        {/* Column mapping info */}
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium mb-2">Colonnes du fichier Excel</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            {EXCEL_COLUMNS_INFO.slice(0, 8).map((col) => (
                              <div key={col.col} className="flex items-center gap-2">
                                <span className="font-mono bg-white px-1.5 py-0.5 rounded border text-xs">{col.col}</span>
                                <span className="text-gray-500">{col.desc}</span>
                              </div>
                            ))}
                          </div>
                          <details className="mt-2">
                            <summary className="text-sm text-[#1e3a5f] cursor-pointer">Voir toutes les colonnes ({EXCEL_COLUMNS_INFO.length})</summary>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm mt-2">
                              {EXCEL_COLUMNS_INFO.map((col) => (
                                <div key={col.col} className="flex items-center gap-2">
                                  <span className="font-mono bg-white px-1.5 py-0.5 rounded border text-xs">{col.col}</span>
                                  <span className="text-gray-500">{col.desc}</span>
                                </div>
                              ))}
                            </div>
                          </details>
                        </div>

                        {/* File dropzone */}
                        {!importFile ? (
                          <div
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-[#1e3a5f] hover:bg-gray-50 transition-colors"
                          >
                            <Icons.Upload />
                            <p className="mt-2 text-gray-600">Glissez votre fichier Excel ici ou cliquez pour sélectionner</p>
                            <p className="text-sm text-gray-400 mt-1">Formats acceptés: .xlsx, .xls, .csv</p>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              onChange={handleFileSelect}
                              className="hidden"
                            />
                          </div>
                        ) : (
                          <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-green-500 flex items-center justify-center text-white">
                                  <Icons.Check />
                                </div>
                                <div>
                                  <p className="font-medium text-green-800">Fichier prêt pour l'import</p>
                                  <p className="text-sm text-green-600">{importFile.name} ({(importFile.size / 1024).toFixed(1)} Ko)</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setImportFile(null)
                                  if (fileInputRef.current) fileInputRef.current.value = ''
                                }}
                                className="px-3 py-1 text-sm text-red-600 hover:bg-red-100 rounded"
                              >
                                Supprimer
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Options */}
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="autoSeal"
                            checked={autoSeal}
                            onChange={(e) => setAutoSeal(e.target.checked)}
                            className="w-4 h-4 rounded border-gray-300 text-[#1e3a5f] focus:ring-[#1e3a5f]"
                          />
                          <label htmlFor="autoSeal" className="text-sm">
                            Sceller automatiquement les diplômes importés
                          </label>
                        </div>

                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setImportWizardStep(1)}
                            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                          >
                            <Icons.ChevronLeft /> Précédent
                          </button>
                          <button
                            type="button"
                            onClick={handleImport}
                            disabled={!importFile || importing}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {importing ? (
                              <>
                                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                                Import en cours...
                              </>
                            ) : (
                              <>
                                <Icons.Upload /> Importer
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}

                    {/* Step 3: Results */}
                    {importWizardStep === 3 && importResult && (
                      <>
                        <div className="border border-gray-200 rounded-lg p-4 space-y-4">
                          <h4 className="font-medium">Résultat de l'import</h4>
                          
                          <div className="grid grid-cols-4 gap-4 text-center">
                            <div className="p-3 bg-gray-50 rounded-lg">
                              <p className="text-2xl font-bold">{importResult.summary.total}</p>
                              <p className="text-sm text-gray-500">Total</p>
                            </div>
                            <div className="p-3 bg-green-50 rounded-lg">
                              <p className="text-2xl font-bold text-green-600">{importResult.summary.imported}</p>
                              <p className="text-sm text-gray-500">Importés</p>
                            </div>
                            <div className="p-3 bg-red-50 rounded-lg">
                              <p className="text-2xl font-bold text-red-600">{importResult.summary.errors}</p>
                              <p className="text-sm text-gray-500">Erreurs</p>
                            </div>
                            <div className="p-3 bg-yellow-50 rounded-lg">
                              <p className="text-2xl font-bold text-yellow-600">{importResult.summary.duplicates}</p>
                              <p className="text-sm text-gray-500">Doublons</p>
                            </div>
                          </div>

                          {importResult.details.errors.length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium mb-2">Erreurs ({importResult.details.errors.length})</h5>
                              <div className="max-h-32 overflow-y-auto text-sm">
                                {importResult.details.errors.slice(0, 10).map((err, i) => (
                                  <div key={i} className="flex gap-2 py-1">
                                    <span className="text-gray-500">Ligne {err.row}:</span>
                                    <span className="text-red-600">{err.error}</span>
                                  </div>
                                ))}
                                {importResult.details.errors.length > 10 && (
                                  <p className="text-gray-400">... et {importResult.details.errors.length - 10} autres</p>
                                )}
                              </div>
                            </div>
                          )}

                          {importResult.details.duplicates.length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium mb-2">Doublons ({importResult.details.duplicates.length})</h5>
                              <div className="max-h-32 overflow-y-auto text-sm">
                                {importResult.details.duplicates.slice(0, 10).map((dup, i) => (
                                  <div key={i} className="flex gap-2 py-1">
                                    <span className="text-gray-500">Ligne {dup.row}:</span>
                                    <span className="text-yellow-600">Matricule {dup.matricule} déjà existant</span>
                                  </div>
                                ))}
                                {importResult.details.duplicates.length > 10 && (
                                  <p className="text-gray-400">... et {importResult.details.duplicates.length - 10} autres</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setModal('none')
                              resetImport()
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                          >
                            Fermer
                          </button>
                          <button
                            onClick={() => {
                              resetImport()
                              setImportWizardStep(1)
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]"
                          >
                            Nouvel import
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}

              {/* User Modal */}
              {modal === 'user' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveUser} className="p-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Nom complet *</label>
                      <input
                        type="text"
                        value={userForm.name}
                        onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Email *</label>
                      <input
                        type="email"
                        value={userForm.email}
                        onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Rôle *</label>
                      <select
                        value={userForm.role}
                        onChange={(e) => setUserForm({ ...userForm, role: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                      >
                        {Object.entries(ROLE_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>{label}</option>
                        ))}
                      </select>
                    </div>
                    {!editingItem && (
                      <div>
                        <label className="block text-sm font-medium mb-1">Mot de passe *</label>
                        <input
                          type="password"
                          value={userForm.password}
                          onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required={!editingItem}
                        />
                      </div>
                    )}
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Signatory Modal */}
              {modal === 'signatory' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier le signataire' : 'Nouveau signataire'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveSignatory} className="p-6 space-y-4">
                    
                    {/* Select existing user - only for new signatories */}
                    {!editingItem && (
                      <div>
                        <label className="block text-sm font-medium mb-2">👤 Sélectionner un utilisateur *</label>
                        <select
                          value={signatoryForm.userId || ''}
                          onChange={(e) => {
                            setSignatoryForm({
                              ...signatoryForm,
                              userId: e.target.value,
                            });
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] bg-white"
                          required
                        >
                          <option value="">-- Sélectionner un utilisateur --</option>
                          {users
                            .filter(u => u.isActive)
                            .map(u => {
                              // Show if user already has signatory profiles
                              const signatoryCount = signatories.filter(s => s.userId === u.id).length;
                              return (
                                <option key={u.id} value={u.id}>
                                  {u.name} ({u.email}) - {ROLE_LABELS[u.role] || u.role}
                                  {signatoryCount > 0 && ` [${signatoryCount} profil(s) signataire]`}
                                </option>
                              );
                            })
                          }
                        </select>
                        {users.filter(u => u.isActive).length === 0 && (
                          <p className="text-sm text-amber-600 mt-2">
                            ⚠️ Aucun utilisateur disponible. Créez d'abord un compte utilisateur.
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                          💡 Un même utilisateur peut avoir plusieurs profils de signataire (différents titres/contextes)
                        </p>
                      </div>
                    )}

                    {/* Show user info when editing */}
                    {editingItem && editingItem.user && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="font-medium mb-2">Utilisateur associé</h4>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#1e3a5f]/10 flex items-center justify-center text-[#1e3a5f] font-medium">
                            {editingItem.user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium">{editingItem.user.name}</p>
                            <p className="text-sm text-gray-500">{editingItem.user.email}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Title */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Titre / Fonction *</label>
                      <input
                        type="text"
                        value={signatoryForm.title}
                        onChange={(e) => setSignatoryForm({ ...signatoryForm, title: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        placeholder="Ex: Recteur, Directeur, Doyen, Président du Jury"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Ce titre apparaîtra sur les diplômes signés
                      </p>
                    </div>
                    
                    {/* Options */}
                    <div className="flex flex-col gap-3">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={signatoryForm.canSignBatch ?? true}
                          onChange={(e) => setSignatoryForm({ ...signatoryForm, canSignBatch: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-300 text-[#1e3a5f] focus:ring-[#1e3a5f]"
                        />
                        <span className="text-sm">Peut signer en lot (plusieurs diplômes à la fois)</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={signatoryForm.requirePassword ?? false}
                          onChange={(e) => setSignatoryForm({ ...signatoryForm, requirePassword: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-300 text-[#1e3a5f] focus:ring-[#1e3a5f]"
                        />
                        <span className="text-sm">Nécessite une confirmation pour signer</span>
                      </label>
                    </div>

                    {/* Image upload section - only when editing */}
                    {editingItem && (
                      <div className="border-t pt-4 mt-4">
                        <h4 className="font-medium mb-3">Images de signature</h4>
                        <div className="grid grid-cols-2 gap-4">
                          {/* Signature Image */}
                          <div>
                            <label className="block text-sm font-medium mb-2">Signature manuscrite</label>
                            {editingItem.signatureImage ? (
                              <div className="relative">
                                <div className="w-full h-20 rounded border overflow-hidden bg-gray-50">
                                  <img src={editingItem.signatureImage} alt="Signature" className="w-full h-full object-contain" />
                                </div>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`/api/signatories/${editingItem.id}/upload`, {
                                        method: 'DELETE',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ field: 'signatureImage' })
                                      });
                                      if (res.ok) loadData();
                                    } catch { }
                                  }}
                                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full"
                                >
                                  <Icons.X />
                                </button>
                              </div>
                            ) : (
                              <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                                <Icons.Upload />
                                <span className="text-xs text-gray-500 mt-1">Uploader</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onload = async (ev) => {
                                        try {
                                          const res = await fetch(`/api/signatories/${editingItem.id}/upload`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ signatureImage: ev.target?.result })
                                          });
                                          if (res.ok) loadData();
                                        } catch { }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>

                          {/* Stamp/Seal Image */}
                          <div>
                            <label className="block text-sm font-medium mb-2">Sceau / Cachet</label>
                            {editingItem.stampImage || editingItem.sealImage ? (
                              <div className="relative">
                                <div className="w-full h-20 rounded border overflow-hidden bg-gray-50">
                                  <img src={editingItem.stampImage || editingItem.sealImage} alt="Sceau" className="w-full h-full object-contain" />
                                </div>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const res = await fetch(`/api/signatories/${editingItem.id}/upload`, {
                                        method: 'DELETE',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ field: editingItem.stampImage ? 'stampImage' : 'sealImage' })
                                      });
                                      if (res.ok) loadData();
                                    } catch { }
                                  }}
                                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full"
                                >
                                  <Icons.X />
                                </button>
                              </div>
                            ) : (
                              <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                                <Icons.Upload />
                                <span className="text-xs text-gray-500 mt-1">Uploader</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onload = async (ev) => {
                                        try {
                                          const res = await fetch(`/api/signatories/${editingItem.id}/upload`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ stampImage: ev.target?.result })
                                          });
                                          if (res.ok) loadData();
                                        } catch { }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          💡 Importez les images de signature et sceau pour que le signataire puisse signer des diplômes
                        </p>
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button 
                        type="submit" 
                        className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={!editingItem && !signatoryForm.userId}
                      >
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Batch Sign Modal */}
              {modal === 'batchSign' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">Signature en lot</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <div className="p-6 space-y-6">
                    {/* Select Signatory with Status Indicators */}
                    <div>
                      <label className="block text-sm font-medium mb-2">Signataire *</label>
                      
                      {/* List of signatories with status indicators */}
                      <div className="border border-gray-200 rounded-lg divide-y max-h-64 overflow-y-auto">
                        {allActiveSignatories.length === 0 ? (
                          <div className="p-4 text-center text-gray-500 text-sm">
                            Aucun signataire actif. Veuillez d&apos;abord créer un signataire.
                          </div>
                        ) : (
                          allActiveSignatories.map((s) => {
                            const hasSignature = !!s.signatureImage
                            const hasStamp = !!(s.stampImage || s.sealImage)
                            const canSign = hasSignature && hasStamp
                            
                            return (
                              <div
                                key={s.id}
                                onClick={() => canSign && setBatchSignSignatoryId(s.id)}
                                className={`p-3 flex items-center justify-between transition-colors ${
                                  canSign 
                                    ? `cursor-pointer hover:bg-blue-50 ${batchSignSignatoryId === s.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''}`
                                    : 'bg-gray-50 cursor-not-allowed opacity-75'
                                }`}
                              >
                                <div className="flex-1">
                                  <p className={`font-medium ${canSign ? 'text-gray-900' : 'text-gray-500'}`}>
                                    {s.name}
                                  </p>
                                  <p className="text-sm text-gray-500">{s.title}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {/* Signature Status */}
                                  <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                    hasSignature 
                                      ? 'bg-green-100 text-green-700' 
                                      : 'bg-red-100 text-red-700'
                                  }`}>
                                    {hasSignature ? (
                                      <>
                                        <Icons.Check />
                                        <span>Signature</span>
                                      </>
                                    ) : (
                                      <>
                                        <Icons.X />
                                        <span>Sans signature</span>
                                      </>
                                    )}
                                  </div>
                                  {/* Stamp/Seal Status */}
                                  <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                    hasStamp 
                                      ? 'bg-green-100 text-green-700' 
                                      : 'bg-red-100 text-red-700'
                                  }`}>
                                    {hasStamp ? (
                                      <>
                                        <Icons.Check />
                                        <span>Sceau</span>
                                      </>
                                    ) : (
                                      <>
                                        <Icons.X />
                                        <span>Sans sceau</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                      
                      {!batchSignSignatoryId && allActiveSignatories.length > 0 && activeSignatoriesWithImages.length === 0 && (
                        <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <p className="text-sm text-amber-700">
                            <strong>⚠️ Attention :</strong> Aucun signataire n&apos;a importé à la fois sa signature ET son sceau. 
                            Veuillez modifier les signataires pour importer les images manquantes.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Notes (optionnel)</label>
                      <textarea
                        value={batchSignNotes}
                        onChange={(e) => setBatchSignNotes(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        rows={2}
                        placeholder="Notes pour cette signature..."
                      />
                    </div>

                    {/* Select Diplomas */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium">Diplômes à signer ({batchSignDiplomaIds.length} sélectionné(s))</label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setBatchSignDiplomaIds(signableDiplomas.map(d => d.id))}
                            className="text-xs text-[#1e3a5f] hover:underline"
                          >
                            Tout sélectionner
                          </button>
                          <button
                            type="button"
                            onClick={() => setBatchSignDiplomaIds([])}
                            className="text-xs text-gray-500 hover:underline"
                          >
                            Tout désélectionner
                          </button>
                        </div>
                      </div>
                      <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                        {signableDiplomas.length === 0 ? (
                          <div className="p-4 text-center text-gray-500 text-sm">
                            Aucun diplôme à signer (tous sont déjà signés ou publiés)
                          </div>
                        ) : (
                          <table className="w-full">
                            <thead className="bg-gray-50 sticky top-0">
                              <tr>
                                <th className="w-10 px-3 py-2"></th>
                                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Matricule</th>
                                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Nom</th>
                                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Diplôme</th>
                                <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">Signatures</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {signableDiplomas.map((diploma) => (
                                <tr key={diploma.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => {
                                  setBatchSignDiplomaIds(prev => 
                                    prev.includes(diploma.id) 
                                      ? prev.filter(id => id !== diploma.id)
                                      : [...prev, diploma.id]
                                  )
                                }}>
                                  <td className="px-3 py-2">
                                    {batchSignDiplomaIds.includes(diploma.id) ? (
                                      <Icons.Checkbox />
                                    ) : (
                                      <Icons.CheckboxEmpty />
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-sm font-mono">{diploma.studentMatricule}</td>
                                  <td className="px-3 py-2 text-sm">{diploma.studentName}</td>
                                  <td className="px-3 py-2 text-sm">{diploma.degreeType}</td>
                                  <td className="px-3 py-2 text-sm">
                                    <span className={diploma.signatureCount >= diploma.requiredSignatures ? 'text-green-600' : ''}>
                                      {diploma.signatureCount}/{diploma.requiredSignatures}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>

                    {/* Batch Sign Result */}
                    {batchSignResult && (
                      <div className="border border-gray-200 rounded-lg p-4 space-y-3">
                        <h4 className="font-medium">Résultat de la signature</h4>
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div className="p-3 bg-green-50 rounded-lg">
                            <p className="text-2xl font-bold text-green-600">{batchSignResult.summary.signed}</p>
                            <p className="text-sm text-gray-500">Signés</p>
                          </div>
                          <div className="p-3 bg-yellow-50 rounded-lg">
                            <p className="text-2xl font-bold text-yellow-600">{batchSignResult.summary.alreadySigned}</p>
                            <p className="text-sm text-gray-500">Déjà signés</p>
                          </div>
                          <div className="p-3 bg-red-50 rounded-lg">
                            <p className="text-2xl font-bold text-red-600">{batchSignResult.summary.failed}</p>
                            <p className="text-sm text-gray-500">Échecs</p>
                          </div>
                        </div>
                        {batchSignResult.details.failed.length > 0 && (
                          <div className="text-sm text-red-600">
                            {batchSignResult.details.failed.map((f, i) => (
                              <div key={i}>Diplôme {f.diplomaId}: {f.error}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setModal('none')}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        Fermer
                      </button>
                      <button
                        onClick={handleBatchSign}
                        disabled={!batchSignSignatoryId || batchSignDiplomaIds.length === 0 || batchSigning}
                        className="flex items-center gap-2 px-4 py-2 bg-[#c9a227] text-white rounded-lg hover:bg-[#b8931f] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {batchSigning ? (
                          <>
                            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                            Signature en cours...
                          </>
                        ) : (
                          <>
                            <Icons.Pen /> Signer {batchSignDiplomaIds.length} diplôme(s)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* View Signatures Modal */}
              {modal === 'viewSignatures' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">Signatures du diplôme</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <div className="p-6">
                    {viewingDiplomaSignatures.length === 0 ? (
                      <div className="text-center text-gray-500 py-8">
                        <Icons.Pen />
                        <p className="mt-2">Aucune signature pour ce diplôme</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {viewingDiplomaSignatures.map((sig) => (
                          <div key={sig.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
                            <div className="w-10 h-10 rounded-full bg-[#1e3a5f]/10 flex items-center justify-center text-[#1e3a5f]">
                              <Icons.Pen />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">{sig.signatory?.name}</p>
                                  <p className="text-sm text-gray-500">{sig.signatory?.title}</p>
                                </div>
                                <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                  Signé
                                </span>
                              </div>
                              <p className="text-xs text-gray-400 mt-1">
                                {new Date(sig.signedAt).toLocaleString('fr-FR')}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-end pt-4">
                      <button
                        onClick={() => setModal('none')}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        Fermer
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Preview Modal */}
              {modal === 'preview' && previewDiploma && (
                <>
                  <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="text-lg font-semibold">Aperçu du diplôme</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <div className="p-4">
                    {/* SVG Preview - Official Template */}
                    <div className="border border-gray-200 rounded-lg overflow-hidden mb-4 bg-gray-50" style={{ maxHeight: '500px', overflow: 'auto' }}>
                      <svg
                        viewBox="0 0 1050 750"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-full bg-white"
                        style={{ minWidth: '800px' }}
                      >
                        {/* Background */}
                        <rect width="1050" height="750" fill="white"/>
                        
                        {/* Decorative border */}
                        <rect x="8" y="8" width="1034" height="734" fill="none" stroke="#8B1A1A" strokeWidth="4"/>
                        <rect x="16" y="16" width="1018" height="718" fill="none" stroke="#8B1A1A" strokeWidth="1.5" strokeDasharray="6,4"/>
                        <rect x="22" y="22" width="1006" height="706" fill="none" stroke="#8B1A1A" strokeWidth="3"/>
                        
                        {/* Corner decorations */}
                        <rect x="8" y="8" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
                        <rect x="982" y="8" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
                        <rect x="8" y="682" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
                        <rect x="982" y="682" width="60" height="60" fill="#8B1A1A" opacity="0.15"/>
                        <line x1="8" y1="68" x2="68" y2="8" stroke="#8B1A1A" strokeWidth="1.5"/>
                        <line x1="982" y1="8" x2="1042" y2="68" stroke="#8B1A1A" strokeWidth="1.5"/>
                        <line x1="8" y1="682" x2="68" y2="742" stroke="#8B1A1A" strokeWidth="1.5"/>
                        <line x1="982" y1="742" x2="1042" y2="682" stroke="#8B1A1A" strokeWidth="1.5"/>
                        
                        {/* Header Left (French) */}
                        <text x="175" y="50" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">REPUBLIQUE DU CAMEROUN</text>
                        <text x="175" y="62" textAnchor="middle" fontSize="8" fill="#000" fontStyle="italic">Paix- Travail- Patrie</text>
                        <text x="175" y="74" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="175" y="86" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">MINISTERE DE L&apos;ENSEIGNEMENT</text>
                        <text x="175" y="97" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">SUPERIEUR</text>
                        <text x="175" y="108" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="175" y="120" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">{(previewDiploma.tenant?.name || 'UNIVERSITÉ DE DSCHANG').toUpperCase()}</text>
                        <text x="175" y="131" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="175" y="143" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">FACULTE DES SCIENCES</text>
                        
                        {/* Header Right (English) */}
                        <text x="875" y="50" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">REPUBLIC OF CAMEROON</text>
                        <text x="875" y="62" textAnchor="middle" fontSize="8" fill="#000" fontStyle="italic">Peace - Work - Fatherland</text>
                        <text x="875" y="74" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="875" y="86" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">THE MINISTRY OF HIGHER EDUCATION</text>
                        <text x="875" y="97" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="875" y="109" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">THE UNIVERSITY OF DSCHANG</text>
                        <text x="875" y="120" textAnchor="middle" fontSize="7.5" fill="#000">- - - - - - - - - - - - -</text>
                        <text x="875" y="132" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#000">FACULTY OF SCIENCE</text>
                        
                        {/* University Logo */}
                        <circle cx="525" cy="95" r="48" fill="none" stroke="#8B1A1A" strokeWidth="2"/>
                        <circle cx="525" cy="95" r="44" fill="#f5f0e8" stroke="#8B1A1A" strokeWidth="1"/>
                        <text x="525" y="82" textAnchor="middle" fontSize="9" fill="#8B1A1A" fontWeight="bold">UNIVERSITÉ</text>
                        <text x="525" y="93" textAnchor="middle" fontSize="8" fill="#8B1A1A">DE DSCHANG</text>
                        <text x="525" y="106" textAnchor="middle" fontSize="22" fill="#8B1A1A">🎓</text>
                        
                        {/* MINESUP Logo */}
                        <rect x="930" y="55" width="65" height="65" rx="5" fill="#f0f0f0" stroke="#999" strokeWidth="1"/>
                        <text x="962" y="78" textAnchor="middle" fontSize="8" fill="#333" fontWeight="bold">MINESUP</text>
                        <text x="962" y="108" textAnchor="middle" fontSize="22">🏛️</text>
                        
                        {/* Title */}
                        <text x="525" y="185" textAnchor="middle" fontSize="30" fontWeight="bold" fill="#1a1a6e" fontFamily="serif" fontStyle="italic">Diplôme de {previewDiploma.degreeType || 'Licence'}</text>
                        <text x="525" y="215" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#1a1a6e" fontFamily="serif" fontStyle="italic">{previewDiploma.degreeType === 'Master' ? "Master's degree" : "Bachelor's degree"}</text>
                        <line x1="200" y1="222" x2="850" y2="222" stroke="#8B1A1A" strokeWidth="1.5"/>
                        
                        {/* Legal text */}
                        <text x="45" y="240" fontSize="8" fill="#111">Vu la Loi n°2023/007 du 25 juillet 2023, portant orientation de l&apos;Enseignement Supérieur au Cameroun;</text>
                        <text x="45" y="251" fontSize="8" fill="#111">Mindful of Law of n°2023/007 of 25 July 2023 on the orientation of Higher Education in Cameroon;</text>

                        <text x="45" y="264" fontSize="8" fill="#111">Vu le Décret n°2012/433 du 01 octobre 2012 portant organisation du Ministère de l&apos;enseignement supérieur ;</text>
                        <text x="45" y="275" fontSize="8" fill="#111">Mindful of Decree n°2012/433 of 01 October 2012 to organize the Ministry of Higher Education;</text>

                        <text x="45" y="288" fontSize="8" fill="#111">VU le Décret n°93/029 du 19 janvier 1993 portant organisation administrative et académique de l&apos;Université de Dschang;</text>
                        <text x="45" y="299" fontSize="8" fill="#111">Mindful of Decree n°93/029 of 19th January 1993 bearing on the administrative and academic organization of the University of Dschang;</text>

                        <text x="45" y="312" fontSize="8" fill="#111">Vu l&apos;Arrêté n°18/00035/MINESUP/SG/DDES/DAJ du 29 janvier 2018 portant organisation du système Licence, Master, Doctorat/PhD</text>
                        <text x="45" y="323" fontSize="8" fill="#111">(LMD) dans l&apos;enseignement supérieur camerounais ;</text>
                        <text x="45" y="334" fontSize="8" fill="#111">Mindful of Order n°18/00035/MINESUP/SG/DDES/DAJ of 29 January 2018 to organise the Bachelor, Master, PhD (BMP) system in</text>
                        <text x="45" y="345" fontSize="8" fill="#111">the Cameroon higher education ;</text>
                        
                        {/* Session */}
                        <text x="45" y="362" fontSize="8.5" fill="#111">Vu les procès-verbaux des délibérations du jury de la session de</text>
                        <text x="382" y="362" fontSize="10" fill="#000" fontStyle="italic" fontWeight="bold" fontFamily="'Brush Script MT', cursive">{previewDiploma.session || 'Janvier 2024'}</text>
                        <text x="45" y="376" fontSize="8.5" fill="#111">Mindful of the official report of the deliberations of the Jury on</text>
                        <text x="350" y="376" fontSize="10" fill="#000" fontStyle="italic" fontWeight="bold" fontFamily="'Brush Script MT', cursive">February 2024</text>
                        
                        <line x1="45" y1="384" x2="650" y2="384" stroke="#555" strokeWidth="0.5"/>
                        
                        {/* Est délivré à */}
                        <text x="45" y="400" fontSize="9" fill="#111">Est délivré à M./Mme/ Mlle :</text>
                        <text x="45" y="413" fontSize="8.5" fill="#111" fontStyle="italic">Is conferred to Mr./Mrs./Miss :</text>
                        <text x="270" y="406" fontSize="22" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.studentName}</text>
                        <line x1="265" y1="415" x2="780" y2="415" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Birth info */}
                        <text x="45" y="433" fontSize="9" fill="#111">Né(e) le</text>
                        <text x="45" y="445" fontSize="8.5" fill="#111" fontStyle="italic">Born on</text>
                        <text x="105" y="439" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.dateOfBirth ? new Date(previewDiploma.dateOfBirth).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</text>
                        <line x1="100" y1="448" x2="290" y2="448" stroke="#333" strokeWidth="0.8"/>
                        <text x="300" y="433" fontSize="9" fill="#111">à/at</text>
                        <text x="340" y="439" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.placeOfBirth || ''}</text>
                        <line x1="335" y1="448" x2="620" y2="448" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Diplôme délivré */}
                        <text x="45" y="465" fontSize="9" fill="#111" fontStyle="italic">Le Diplôme de {previewDiploma.degreeType || 'Licence'}</text>
                        <text x="45" y="478" fontSize="8.5" fill="#111" fontStyle="italic">The {previewDiploma.degreeType === 'Master' ? "Master's" : "Bachelor's"} degree</text>
                        <line x1="45" y1="486" x2="750" y2="486" stroke="#555" strokeWidth="0.5"/>
                        
                        {/* Filière / Field */}
                        <text x="45" y="503" fontSize="9" fill="#111">Filière/Field :</text>
                        <text x="148" y="503" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.fieldOfStudy}</text>
                        <line x1="144" y1="510" x2="500" y2="510" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Option / Major */}
                        <text x="45" y="525" fontSize="9" fill="#111">Option/Major :</text>
                        <text x="148" y="525" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.option || previewDiploma.specialization || ''}</text>
                        <line x1="144" y1="533" x2="620" y2="533" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Footer text */}
                        <text x="300" y="555" textAnchor="middle" fontSize="8.5" fill="#111" fontStyle="italic">En foi de quoi le présent diplôme lui est délivré pour servir et valoir ce que de droit.</text>
                        <text x="300" y="567" textAnchor="middle" fontSize="8" fill="#111" fontStyle="italic">In witness whereof this diploma is issued to serve as and where necessary.</text>
                        
                        {/* Right side - Number, QR, Matricule, Mention, Grade */}
                        <text x="800" y="248" fontSize="8" fill="#111">N°</text>
                        <text x="815" y="248" fontSize="9" fontWeight="bold" fill="#000">{previewDiploma.verificationCode || previewDiploma.studentMatricule}</text>
                        
                        {/* QR Code placeholder */}
                        <rect x="820" y="258" width="90" height="90" fill="#f9f9f9" stroke="#333" strokeWidth="1.5"/>
                        <text x="865" y="308" textAnchor="middle" fontSize="9" fill="#555">[ QR CODE ]</text>
                        
                        {/* Matricule */}
                        <text x="790" y="430" fontSize="9" fill="#111">Matricule</text>
                        <text x="790" y="442" fontSize="8.5" fill="#111" fontStyle="italic">Registration n°</text>
                        <text x="790" y="460" fontSize="11" fontWeight="bold" fill="#000">{previewDiploma.studentMatricule}</text>
                        <line x1="788" y1="464" x2="1005" y2="464" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Mention */}
                        <text x="790" y="503" fontSize="9" fill="#111">Mention :</text>
                        <text x="855" y="503" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.mention || 'Passable'}</text>
                        <line x1="853" y1="510" x2="1005" y2="510" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Grade */}
                        <text x="790" y="527" fontSize="9" fill="#111">Grade :</text>
                        <text x="840" y="527" fontSize="13" fill="#000" fontFamily="'Brush Script MT', cursive" fontStyle="italic">{previewDiploma.mention === 'Très Bien' ? 'A / Excellent' : previewDiploma.mention === 'Bien' ? 'B+ / Very Good' : previewDiploma.mention === 'Assez Bien' ? 'B / Good' : 'C / Average'}</text>
                        <line x1="838" y1="534" x2="1005" y2="534" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Date */}
                        <text x="790" y="555" fontSize="8.5" fill="#111">Fait à Yaoundé, le</text>
                        <text x="790" y="567" fontSize="8" fill="#111" fontStyle="italic">Done in Yaoundé, on the</text>
                        <text x="790" y="582" fontSize="10" fontWeight="bold" fill="#000">{new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</text>
                        
                        {/* Signatures */}
                        <text x="200" y="590" textAnchor="middle" fontSize="8" fill="#111">LE RECTEUR</text>
                        <text x="200" y="600" textAnchor="middle" fontSize="8" fill="#111" fontStyle="italic">THE RECTOR</text>
                        <text x="200" y="635" textAnchor="middle" fontSize="30" fill="#1a1a6e" fontFamily="'Brush Script MT', cursive" fontStyle="italic" opacity="0.6">Ahululo</text>
                        <line x1="130" y1="648" x2="280" y2="648" stroke="#333" strokeWidth="0.8"/>
                        <text x="200" y="660" textAnchor="middle" fontSize="7.5" fill="#111">L&apos;IMPETRANT (E)</text>
                        <text x="200" y="670" textAnchor="middle" fontSize="7.5" fill="#111" fontStyle="italic">THE BEARER</text>
                        
                        <text x="870" y="575" textAnchor="middle" fontSize="7.5" fill="#111">LE MINISTRE D&apos;ETAT, MINISTRE DE L&apos;ENSEIGNEMENT SUPERIEUR</text>
                        <text x="870" y="585" textAnchor="middle" fontSize="7.5" fill="#111">CHANCELIER DES ORDRES ACADEMIQUES</text>
                        <text x="870" y="638" textAnchor="middle" fontSize="28" fill="#1a1a6e" fontFamily="'Brush Script MT', cursive" fontStyle="italic" opacity="0.6">Ministre</text>
                        <line x1="790" y1="648" x2="960" y2="648" stroke="#333" strokeWidth="0.8"/>
                        
                        {/* Watermark */}
                        <circle cx="525" cy="430" r="200" fill="none" stroke="#8B1A1A" strokeWidth="0.5" opacity="0.12"/>
                        <text x="525" y="445" textAnchor="middle" fontSize="42" fill="#8B1A1A" opacity="0.06" fontWeight="bold" transform="rotate(-30, 525, 430)">UNIVERSITÉ DE DSCHANG</text>
                        
                        {/* Red stamp */}
                        <circle cx="370" cy="490" r="55" fill="none" stroke="#cc0000" strokeWidth="2" opacity="0.4"/>
                        <text x="370" y="478" textAnchor="middle" fontSize="8" fill="#cc0000" opacity="0.5">UNIVERSITÉ DE DSCHANG</text>
                        <text x="370" y="490" textAnchor="middle" fontSize="7" fill="#cc0000" opacity="0.5">FACULTÉ DES SCIENCES</text>
                        <text x="370" y="504" textAnchor="middle" fontSize="8" fill="#cc0000" opacity="0.5">OFFICIEL</text>
                      </svg>
                    </div>
                    
                    {/* Info cards */}
                    <div className="grid grid-cols-3 gap-3 text-sm mb-4">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-gray-500">Signatures</p>
                        <p className="font-medium">{previewDiploma.signatureCount}/{previewDiploma.requiredSignatures}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-gray-500">Moyenne</p>
                        <p className="font-medium">{previewDiploma.average?.toFixed(2) || '-'}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-gray-500">Statut</p>
                        <p className="font-medium">{DIPLOMA_STATUS_LABELS[previewDiploma.status]}</p>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleViewSignatures(previewDiploma.id)}
                        className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        <Icons.Eye /> Voir signatures
                      </button>
                      {/* PDF disponible pour les diplômes signés ou publiés */}
                      {['SIGNED', 'PUBLISHED'].includes(previewDiploma.status) && (
                        <button
                          onClick={() => handleGeneratePDF(previewDiploma.id)}
                          className="flex items-center gap-2 px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]"
                        >
                          <Icons.PDF /> Télécharger PDF
                        </button>
                      )}
                      {/* Bouton Sceller pour les brouillons et en attente */}
                      {(previewDiploma.status === 'DRAFT' || previewDiploma.status === 'PENDING') && (
                        <button
                          onClick={() => {
                            handleSealDiploma(previewDiploma.id)
                            setModal('none')
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          <Icons.Seal /> Sceller
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Class Level Modal */}
              {modal === 'classLevel' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier la classe' : 'Nouvelle classe'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveClassLevel} className="p-6 space-y-4">
                    {/* Sélection du tenant - Obligatoire pour nouvelle classe */}
                    {!editingItem && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          🏛️ Faculté / Organisme *
                        </label>
                        <select
                          value={classLevelForm.tenantId}
                          onChange={(e) => setClassLevelForm({ ...classLevelForm, tenantId: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] bg-white"
                          required
                        >
                          <option value="">-- Sélectionner une faculté/organisme --</option>
                          {tenants
                            .filter(t => t.isActive && (t.type === 'FACULTY' || t.type === 'DEPARTMENT' || t.type === 'INSTITUTION' || t.type === 'UNIVERSITY'))
                            .map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({TENANT_TYPE_LABELS[t.type]})
                              </option>
                            ))
                          }
                        </select>
                        <p className="text-xs text-gray-500 mt-1">
                          Chaque classe doit être rattachée à une faculté ou organisme
                        </p>
                      </div>
                    )}
                    
                    {/* Affichage du tenant en mode édition */}
                    {editingItem && editingItem.tenant && (
                      <div className="bg-gray-50 rounded-lg p-3">
                        <span className="text-sm text-gray-600">Rattachée à: </span>
                        <span className="font-medium">{editingItem.tenant.name}</span>
                      </div>
                    )}
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                      <input
                        type="text"
                        value={classLevelForm.name}
                        onChange={(e) => setClassLevelForm({ ...classLevelForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        placeholder="Ex: Master 1, Licence 3"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
                        <input
                          type="text"
                          value={classLevelForm.code}
                          onChange={(e) => setClassLevelForm({ ...classLevelForm, code: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          placeholder="Ex: M1, L3"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Niveau *</label>
                        <input
                          type="number"
                          value={classLevelForm.level}
                          onChange={(e) => setClassLevelForm({ ...classLevelForm, level: parseInt(e.target.value) || 1 })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          min="1"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cycle</label>
                      <select
                        value={classLevelForm.cycle}
                        onChange={(e) => setClassLevelForm({ ...classLevelForm, cycle: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                      >
                        <option value="">Sélectionner...</option>
                        <option value="Licence">Licence</option>
                        <option value="Master">Master</option>
                        <option value="Doctorat">Doctorat</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={classLevelForm.isActive}
                        onChange={(e) => setClassLevelForm({ ...classLevelForm, isActive: e.target.checked })}
                        className="rounded border-gray-300"
                      />
                      <label className="text-sm text-gray-700">Classe active</label>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Academic Year Modal */}
              {modal === 'academicYear' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">{editingItem ? 'Modifier l\'année scolaire' : 'Nouvelle année scolaire'}</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <form onSubmit={handleSaveAcademicYear} className="p-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                      <input
                        type="text"
                        value={academicYearForm.name}
                        onChange={(e) => setAcademicYearForm({ ...academicYearForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                        placeholder="Ex: 2023-2024"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date début *</label>
                        <input
                          type="date"
                          value={academicYearForm.startDate}
                          onChange={(e) => setAcademicYearForm({ ...academicYearForm, startDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date fin *</label>
                        <input
                          type="date"
                          value={academicYearForm.endDate}
                          onChange={(e) => setAcademicYearForm({ ...academicYearForm, endDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={academicYearForm.isCurrent}
                        onChange={(e) => setAcademicYearForm({ ...academicYearForm, isCurrent: e.target.checked })}
                        className="rounded border-gray-300"
                      />
                      <label className="text-sm text-gray-700">Année scolaire en cours</label>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                      <button type="button" onClick={() => setModal('none')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Annuler
                      </button>
                      <button type="submit" className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]">
                        {editingItem ? 'Modifier' : 'Créer'}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* Archive Confirmation Modal */}
              {modal === 'archive' && archiveToProcess && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">Archiver l'année scolaire</h3>
                    <button onClick={() => { setModal('none'); setArchiveToProcess(null) }} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <Icons.Archive />
                        <div>
                          <h4 className="font-medium text-purple-800">Confirmer l'archivage</h4>
                          <p className="text-sm text-purple-600 mt-1">
                            Vous êtes sur le point d'archiver l'année scolaire <strong>{archiveToProcess.name}</strong>.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h5 className="font-medium mb-2">Détails de l'archive</h5>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Diplômes concernés:</span>
                          <p className="font-medium">{archiveToProcess._count?.diplomas || 0} diplôme(s)</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Format d'export:</span>
                          <p className="font-medium">JSON</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <Icons.Warning />
                        <div className="text-sm text-yellow-800">
                          <p className="font-medium">Attention</p>
                          <ul className="list-disc list-inside mt-1 space-y-1">
                            <li>L'année scolaire sera marquée comme archivée</li>
                            <li>Les diplômes seront figés (lecture seule)</li>
                            <li>Les données seront exportables en JSON</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <button 
                        type="button" 
                        onClick={() => { setModal('none'); setArchiveToProcess(null) }} 
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        Annuler
                      </button>
                      <button 
                        onClick={handleArchiveYear}
                        disabled={archiving}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                      >
                        {archiving ? (
                          <>
                            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                            Archivage en cours...
                          </>
                        ) : (
                          <>
                            <Icons.Archive /> Archiver
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Settings Modal */}
              {modal === 'settings' && (
                <>
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-semibold">Paramètres</h3>
                    <button onClick={() => setModal('none')} className="text-gray-400 hover:text-gray-600">
                      <Icons.Close />
                    </button>
                  </div>
                  <div className="p-6 space-y-6">
                    {/* User Info */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Icons.User />
                        Informations utilisateur
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Nom:</span>
                          <span className="font-medium">{user?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Email:</span>
                          <span className="font-medium">{user?.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Rôle:</span>
                          <span className="font-medium">{ROLE_LABELS[user?.role || ''] || user?.role}</span>
                        </div>
                      </div>
                    </div>

                    {/* Table Settings */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Icons.Columns />
                        Paramètres d'affichage
                      </h4>
                      <p className="text-sm text-gray-500 mb-3">
                        Les paramètres de pagination et de visibilité des colonnes sont sauvegardés automatiquement dans votre navigateur.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Taille de page par défaut</span>
                          <select 
                            className="px-3 py-1 border rounded text-sm"
                            value={diplomaPagination.pageSize}
                            onChange={(e) => setDiplomaPagination(prev => ({ ...prev, pageSize: parseInt(e.target.value) }))}
                          >
                            {PAGE_SIZE_OPTIONS.map(size => (
                              <option key={size} value={size}>{size} lignes</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Icons.Settings />
                        Actions rapides
                      </h4>
                      <div className="space-y-2">
                        <button 
                          type="button"
                          onClick={() => {
                            // Reset all localStorage settings
                            localStorage.clear();
                            showNotification('success', 'Paramètres réinitialisés. La page va se recharger.');
                            setTimeout(() => window.location.reload(), 1500);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded flex items-center gap-2"
                        >
                          <Icons.Delete />
                          Réinitialiser tous les paramètres
                        </button>
                      </div>
                    </div>

                    {/* Application Logo - Only for admins */}
                    {(user?.role === 'SUPER_ADMIN' || user?.role === 'SYSTEM_OWNER') && (
                      <div className="bg-gradient-to-r from-[#1e3a5f]/5 to-[#c9a227]/5 rounded-lg p-4 border border-[#1e3a5f]/20">
                        <h4 className="font-medium mb-3 flex items-center gap-2 text-[#1e3a5f]">
                          <Icons.Image />
                          Logo de l'application
                        </h4>
                        <p className="text-xs text-gray-500 mb-3">
                          Ce logo apparaîtra sur la page de connexion et dans l'interface de l'application.
                        </p>
                        <div className="space-y-4">
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-lg bg-white border-2 border-[#c9a227] flex items-center justify-center overflow-hidden shadow-md">
                              {appSettings.appLogo ? (
                                <img src={appSettings.appLogo} alt="Logo App" className="w-full h-full object-contain" />
                              ) : (
                                <span className="text-[#1e3a5f] text-2xl font-bold">
                                  {appSettings.appName?.charAt(0) || 'D'}
                                </span>
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">
                                Logo de l'application affiché sur la page de connexion et dans la barre latérale.
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                Formats: PNG, JPG, SVG. Max: 2MB
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <label className="flex-1 cursor-pointer">
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/svg+xml"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0]
                                  if (!file) return
                                  
                                  if (file.size > 2 * 1024 * 1024) {
                                    showNotification('error', 'Le fichier est trop volumineux (max 2MB)')
                                    return
                                  }
                                  
                                  try {
                                    const reader = new FileReader()
                                    reader.onload = async (event) => {
                                      const base64 = event.target?.result as string
                                      
                                      // Update app settings
                                      const res = await fetch('/api/settings', {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ appLogo: base64 }),
                                      })
                                      
                                      if (res.ok) {
                                        showNotification('success', 'Logo de l\'application mis à jour')
                                        loadAppSettings()
                                      } else {
                                        const data = await res.json()
                                        showNotification('error', data.error || 'Erreur lors de la mise à jour')
                                      }
                                    }
                                    reader.readAsDataURL(file)
                                  } catch (err) {
                                    showNotification('error', 'Erreur lors du chargement du logo')
                                  }
                                }}
                              />
                              <span className="block text-center px-4 py-2 bg-[#c9a227] text-white rounded-lg hover:bg-[#b8931f] cursor-pointer text-sm font-medium">
                                Changer le logo
                              </span>
                            </label>
                            {appSettings.appLogo && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch('/api/settings', {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ appLogo: null }),
                                    })
                                    
                                    if (res.ok) {
                                      showNotification('success', 'Logo de l\'application supprimé')
                                      loadAppSettings()
                                    }
                                  } catch (err) {
                                    showNotification('error', 'Erreur lors de la suppression')
                                  }
                                }}
                                className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm"
                              >
                                Supprimer
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Logo Upload */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Icons.Image />
                        Logo de l'organisation
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="w-20 h-20 rounded-lg bg-[#1e3a5f] flex items-center justify-center overflow-hidden">
                            {user?.tenant?.logoUrl ? (
                              <img src={user.tenant.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-white text-2xl font-bold">
                                {user?.tenant?.name?.charAt(0) || 'D'}
                              </span>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-gray-600">
                              Logo actuel de votre organisation. Le logo apparaîtra sur les diplômes générés.
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Formats: PNG, JPG, SVG. Max: 2MB
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <label className="flex-1 cursor-pointer">
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/svg+xml"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0]
                                if (!file) return
                                
                                if (file.size > 2 * 1024 * 1024) {
                                  showNotification('error', 'Le fichier est trop volumineux (max 2MB)')
                                  return
                                }
                                
                                try {
                                  const reader = new FileReader()
                                  reader.onload = async (event) => {
                                    const base64 = event.target?.result as string
                                    
                                    // Update tenant logo
                                    const res = await fetch('/api/tenants/' + user?.tenantId, {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ logoUrl: base64 }),
                                    })
                                    
                                    if (res.ok) {
                                      showNotification('success', 'Logo mis à jour avec succès')
                                      // Refresh user data
                                      const authRes = await fetch('/api/auth/me')
                                      if (authRes.ok) {
                                        const authData = await authRes.json()
                                        setUser(authData.user)
                                      }
                                    } else {
                                      const data = await res.json()
                                      showNotification('error', data.error || 'Erreur lors de la mise à jour')
                                    }
                                  }
                                  reader.readAsDataURL(file)
                                } catch (err) {
                                  showNotification('error', 'Erreur lors du chargement du logo')
                                }
                              }}
                            />
                            <span className="block text-center px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] cursor-pointer text-sm">
                              Changer le logo
                            </span>
                          </label>
                          {user?.tenant?.logoUrl && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch('/api/tenants/' + user?.tenantId, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ logoUrl: null }),
                                  })
                                  
                                  if (res.ok) {
                                    showNotification('success', 'Logo supprimé')
                                    const authRes = await fetch('/api/auth/me')
                                    if (authRes.ok) {
                                      const authData = await authRes.json()
                                      setUser(authData.user)
                                    }
                                  }
                                } catch (err) {
                                  showNotification('error', 'Erreur lors de la suppression')
                                }
                              }}
                              className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm"
                            >
                              Supprimer
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* About */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-medium text-blue-800 mb-2">À propos</h4>
                      <p className="text-sm text-blue-600">
                        <strong>DiplomaSecure Pro Enterprise</strong>
                      </p>
                      <p className="text-xs text-blue-500 mt-1">
                        Système de gestion et de vérification des diplômes pour le Ministère de l'Enseignement Supérieur du Cameroun.
                      </p>
                      <p className="text-xs text-blue-400 mt-2">
                        Version 1.0.0
                      </p>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button 
                        type="button"
                        onClick={() => setModal('none')}
                        className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a]"
                      >
                        Fermer
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Credentials Modal - shown outside main modal flow */}
        {showCredentials && signatoryCredentials && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-[#1e3a5f] to-[#2d5a8a] text-white p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                    <Icons.Key />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Identifiants de Connexion</h3>
                    <p className="text-white/80 text-sm">Compte signataire créé</p>
                  </div>
                </div>
              </div>
              
              {/* Warning */}
              <div className="bg-yellow-50 border-b border-yellow-200 p-4">
                <div className="flex items-start gap-3">
                  <Icons.Warning />
                  <div className="text-sm text-yellow-800">
                    <p className="font-semibold">⚠️ IMPORTANT</p>
                    <p className="mt-1">{signatoryCredentials.message}</p>
                  </div>
                </div>
              </div>
              
              {/* Credentials */}
              <div className="p-6 space-y-4">
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 text-sm">Signataire</span>
                    <span className="font-medium">{signatoryCredentials.signatoryName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 text-sm">Organisation</span>
                    <span className="font-medium">{signatoryCredentials.tenantName}</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Email (Identifiant)</label>
                    <div className="bg-[#1e3a5f] text-white px-4 py-3 rounded-lg font-mono text-sm break-all">
                      {signatoryCredentials.email}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Mot de passe</label>
                    <div className="bg-[#1e3a5f] text-white px-4 py-3 rounded-lg font-mono text-lg tracking-wider">
                      {signatoryCredentials.password}
                    </div>
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <button
                    onClick={handlePrintCredentials}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Icons.Download /> Imprimer
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`Email: ${signatoryCredentials.email}\nMot de passe: ${signatoryCredentials.password}`)
                      showNotification('success', 'Identifiants copiés dans le presse-papier')
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    <Icons.Copy /> Copier
                  </button>
                </div>
                
                <button
                  onClick={() => {
                    setShowCredentials(false)
                    setSignatoryCredentials(null)
                  }}
                  className="w-full py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-700"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* User Password Modal - for regenerated passwords */}
        {showPasswordModal && regeneratedPassword && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                    <Icons.Key />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">Nouveau Mot de Passe</h3>
                    <p className="text-white/80 text-sm">Mot de passe régénéré avec succès</p>
                  </div>
                </div>
              </div>
              
              {/* Warning */}
              <div className="bg-yellow-50 border-b border-yellow-200 p-4">
                <div className="flex items-start gap-3">
                  <Icons.Warning />
                  <div className="text-sm text-yellow-800">
                    <p className="font-semibold">⚠️ IMPORTANT</p>
                    <p className="mt-1">Veuillez communiquer ce mot de passe à l'utilisateur. Il ne sera plus affiché après la fermeture de cette fenêtre.</p>
                  </div>
                </div>
              </div>
              
              {/* Credentials */}
              <div className="p-6 space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 text-sm">Utilisateur</span>
                    <span className="font-medium">{regeneratedPassword.userName}</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Email (Identifiant)</label>
                    <div className="bg-amber-600 text-white px-4 py-3 rounded-lg font-mono text-sm break-all">
                      {regeneratedPassword.email}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Nouveau mot de passe</label>
                    <div className="bg-amber-600 text-white px-4 py-3 rounded-lg font-mono text-lg tracking-wider">
                      {regeneratedPassword.password}
                    </div>
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <button
                    onClick={() => {
                      const content = `Identifiants de connexion\n\nUtilisateur: ${regeneratedPassword.userName}\nEmail: ${regeneratedPassword.email}\nMot de passe: ${regeneratedPassword.password}\n\nCe document a été généré le ${new Date().toLocaleDateString('fr-FR')}. Veuillez conserver ces informations en lieu sûr.`;
                      const printWindow = window.open('', '_blank');
                      if (printWindow) {
                        printWindow.document.write(`
                          <!DOCTYPE html>
                          <html>
                          <head>
                            <title>Identifiants - ${regeneratedPassword.userName}</title>
                            <style>
                              body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; max-width: 600px; margin: 0 auto; }
                              .header { text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 20px; margin-bottom: 20px; }
                              .logo { font-size: 24px; font-weight: bold; color: #1e3a5f; }
                              .warning { background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
                              .credentials { background: #1e3a5f; color: white; border-radius: 8px; padding: 20px; }
                              .credential-item { margin-bottom: 12px; }
                              .label { font-size: 12px; opacity: 0.8; margin-bottom: 4px; }
                              .value { font-size: 16px; font-family: monospace; }
                              .password { font-size: 24px; letter-spacing: 2px; text-align: center; padding: 12px; background: rgba(255,255,255,0.1); border-radius: 4px; margin-top: 8px; }
                              .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
                              @media print { .no-print { display: none; } }
                            </style>
                          </head>
                          <body>
                            <div class="header">
                              <div class="logo">🎓 ${appSettings.appName}</div>
                              <p>Identifiants de connexion</p>
                            </div>
                            <div class="warning">
                              <strong>⚠️ IMPORTANT</strong><br>
                              Ce document contient des informations sensibles. Conservez-le en lieu sûr et ne le partagez pas.
                            </div>
                            <div class="credentials">
                              <div class="credential-item">
                                <div class="label">Utilisateur</div>
                                <div class="value">${regeneratedPassword.userName}</div>
                              </div>
                              <div class="credential-item">
                                <div class="label">Email (Identifiant)</div>
                                <div class="value">${regeneratedPassword.email}</div>
                              </div>
                              <div class="credential-item">
                                <div class="label">Mot de passe</div>
                                <div class="password">${regeneratedPassword.password}</div>
                              </div>
                            </div>
                            <div class="footer">
                              Généré le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </body>
                          </html>
                        `);
                        printWindow.document.close();
                        printWindow.print();
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Icons.Download /> Imprimer
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`Email: ${regeneratedPassword.email}\nMot de passe: ${regeneratedPassword.password}`)
                      showNotification('success', 'Identifiants copiés dans le presse-papier')
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    <Icons.Copy /> Copier
                  </button>
                </div>
                
                <button
                  onClick={() => {
                    setShowPasswordModal(false)
                    setRegeneratedPassword(null)
                  }}
                  className="w-full py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-700"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
