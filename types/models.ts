export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MEMBER' | 'APPLICANT';
  companyId: string | null;
  companyName: string | null;
  membershipNo: string | null;
  phone: string | null;
  profileImageUrl: string | null;
  memberCode?: string | null;
  /** True while the user is still signed in with a temporary password. */
  mustChangePassword?: boolean;
};

export type ParticipantInput = {
  fullName: string;
  designation?: string;
  email: string;
  phone: string;
};