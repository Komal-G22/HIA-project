const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function validateUploadFile(
  fileName: string,
  fileSize: number,
  mimeType: string
): { valid: boolean; error?: string } {
  if (!fileName) {
    return { valid: false, error: 'File name is missing.' };
  }

  if (fileSize > MAX_FILE_SIZE) {
    return { valid: false, error: 'File size exceeds maximum permitted limit of 10 MB.' };
  }

  if (!ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())) {
    return {
      valid: false,
      error: 'Invalid file format. Only PDF, JPEG, PNG, and Word documents are permitted.',
    };
  }

  return { valid: true };
}

export function generateStoragePath(category: 'documents' | 'logos' | 'resumes', fileName: string): string {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const timestamp = Date.now();
  return `/uploads/${category}/${timestamp}-${sanitized}`;
}
