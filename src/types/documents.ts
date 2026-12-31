/** What a private document is for. Each purpose belongs to one kind of subject. */
export const DOCUMENT_PURPOSES = ['dispute_evidence', 'identity_document', 'wholesale_verification'] as const
export type DocumentPurpose = typeof DOCUMENT_PURPOSES[number]

/**
 * Uploading a private document.
 *
 * - `dispute_evidence`: `subjectId` is the order id; photos only.
 * - `identity_document`: `subjectId` is the retail store id, or an identity check id while the check is `pending`, `review` or `failed` (up to 5 per check); a photo or a PDF.
 * - `wholesale_verification`: `subjectId` is the wholesale store id; photos only.
 *
 * Photos (JPEG, PNG, WebP, HEIC) are stored re-encoded as WebP. Up to 10 MB.
 */
export interface UploadDocumentInput {
  file: Blob
  purpose: DocumentPurpose
  subjectId: string
}

/** A stored private document. It is read with `documents.get`; it has no public URL. */
/** A short-lived address of one private dispute evidence photo, from `documents.getLink`. */
export interface DocumentLink {
  /** Absolute. A plain GET with no sign-in header returns the photo until it lapses. */
  url: string
  /** ISO 8601. */
  expires_at: string
  /** Seconds the link works from when it was made (300). */
  expires_in: number
}

export interface PrivateDocument {
  /** `doc_…`. Pass it where a document is referred to by id. */
  id: string
  purpose: DocumentPurpose
  content_type: 'image/webp' | 'application/pdf'
  size_bytes: number
  created_at: string
}
