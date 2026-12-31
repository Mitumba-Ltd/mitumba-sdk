import { APIClient } from '../client'
import type { DocumentLink, FileResponse, PrivateDocument, RequestOptions, UploadDocumentInput } from '../types'

/** Whether a stored value refers to a private document (`doc_…`) rather than a URL. */
export function isDocumentId(value: string): boolean {
  return /^doc_[a-z0-9]{1,60}$/.test(value)
}

export class DocumentsModule {
  constructor(private readonly client: APIClient) {}

  /** Upload a private document. Returns its id; the file itself is never public. */
  async upload(input: UploadDocumentInput, options?: RequestOptions): Promise<PrivateDocument> {
    const formData = new FormData()
    formData.append('purpose', input.purpose)
    formData.append('subject_id', input.subjectId)
    formData.append('file', input.file)
    return this.client.post<PrivateDocument>('/listings/documents', formData, options)
  }

  /** Read a private document the signed-in user may see. 404 for any other. */
  async get(documentId: string, options?: RequestOptions): Promise<FileResponse> {
    return this.client.getFile(`/listings/documents/${encodeURIComponent(documentId)}`, undefined, options)
  }

  /**
   * A short-lived address of a private dispute evidence photo, for an image view that cannot send a sign-in header.
   * The caller must be a party of the order. The link lapses after `expires_in` seconds: ask again for a fresh one.
   *
   * @throws {APIError} `404 not_found` (not a document the caller may read), `400 link_not_available` (only dispute
   * evidence can be linked).
   */
  async getLink(documentId: string, options?: RequestOptions): Promise<DocumentLink> {
    const made = await this.client.post<{ path: string; expires_at: string; expires_in: number }>(
      `/listings/documents/${encodeURIComponent(documentId)}/link`, undefined, options,
    )
    return { url: new URL(made.path, this.client.getBaseUrl()).toString(), expires_at: made.expires_at, expires_in: made.expires_in }
  }

  /**
   * Delete a private document the signed-in user uploaded. Refused with 409 document_locked when a decision
   * rests on it (attached dispute evidence, a document on file for verification, a sent application).
   * A second call answers 404.
   */
  async delete(documentId: string, options?: RequestOptions): Promise<{ ok: true }> {
    return this.client.delete<{ ok: true }>(`/listings/documents/${encodeURIComponent(documentId)}`, undefined, options)
  }
}
