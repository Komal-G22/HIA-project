import { normalizeEmail } from '../../lib/shared/validation';

type ApplicationViewer = {
  email: string;
  role: string;
};

export type AccessDenial = {
  status: 401 | 403 | 404;
  error: string;
};

export function getAdminAccessDenial(
  user: ApplicationViewer | null
): AccessDenial | null {
  if (!user) {
    return { status: 401, error: 'Authentication required.' };
  }
  if (user.role !== 'ADMIN') {
    return { status: 403, error: 'Admin access required.' };
  }
  return null;
}

export function getApplicationAccessDenial(
  user: ApplicationViewer | null,
  applicationEmail?: string
): AccessDenial | null {
  if (!user) {
    return { status: 401, error: 'Authentication required.' };
  }
  if (user.role === 'ADMIN') return null;
  if (user.role !== 'APPLICANT' && user.role !== 'MEMBER') {
    return { status: 403, error: 'Application access is restricted.' };
  }
  if (applicationEmail === undefined) return null;

  const userEmail = normalizeEmail(user.email);
  const ownerEmail = normalizeEmail(applicationEmail);
  if (!userEmail || !ownerEmail || userEmail !== ownerEmail) {
    return { status: 404, error: 'Application not found.' };
  }
  return null;
}
