export interface DocumentCategoryKey {
  certificateCode: string;
  documentCode: string;
}

export interface DocumentCategory {
  id: DocumentCategoryKey;
  documentCategoryCode: string;
  documentCategoryDesc: string; // This serves as the Category Description headline!
  documentDesc?: DocumentResponse;        // Resolved from /api/documents/{documentCode}
  priority: number | null;
  printPointNo: number | null;
  mdate: string | null;
  mtime: string | null;
  muser: string | null;
}

export interface DocumentResponse {
  "documentCode": string,
  "documentDesc": string,
  "mdate": string,
  "mtime": string,
  "muser": string
}