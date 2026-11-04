/**
 * Core Type Definitions for Harohalli Industrial Association (HIA) Portal
 */

export type UserRole = 'ADMIN' | 'MEMBER' | 'APPLICANT';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId?: string | null;
  companyName?: string | null;
  membershipNo?: string | null;
}

export type ApplicationStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'MORE_INFO_REQUIRED'
  | 'APPROVED_AWAITING_PAYMENT'
  | 'PAYMENT_PENDING'
  | 'ACTIVE_MEMBER'
  | 'REJECTED';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'COMPLETED' | 'FREE';

export type GrievanceCategory =
  | 'POWER'
  | 'WATER'
  | 'DRAINAGE'
  | 'ROADS'
  | 'SECURITY'
  | 'GOVERNMENT'
  | 'OTHER';

export type GrievancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';

export type GrievanceStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export type InquiryCategory =
  | 'GENERAL'
  | 'MEMBERSHIP'
  | 'EVENTS'
  | 'BUSINESS'
  | 'GRIEVANCE';

export type InquiryStatus = 'NEW' | 'IN_REVIEW' | 'RESPONDED' | 'CLOSED';

export interface ParticipantInput {
  name: string;
  email: string;
  phone: string;
  designation?: string;
}

export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
}
