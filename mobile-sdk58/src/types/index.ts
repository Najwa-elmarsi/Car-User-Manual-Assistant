export type ManualStatus = 'PENDING' | 'INDEXING' | 'INDEXED' | 'FAILED';

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  year: number;
  fuelType: string | null;
  description: string | null;
  totalManuals: number;
  indexedManuals: number;
  availableLanguages: string[];
}

export interface Manual {
  id: number;
  vehicleId: number;
  title: string;
  fileName: string;
  documentType: string;
  language: string;
  officialSourceUrl: string | null;
  pageCount: number | null;
  chunkCount: number | null;
  fileSizeBytes: number | null;
  status: ManualStatus;
  indexedAt: string | null;
}

export interface SourceReference {
  documentId: number | null;
  manualTitle: string;
  fileName: string;
  pageNumber: number | null;
  section: string;
  language: string;
  similarityScore: number | null;
  excerpt: string;
}

export interface ChatRequest {
  vehicleId: number;
  conversationId?: number | null;
  question: string;
}

export interface ChatResponse {
  conversationId: number;
  messageId: number;
  vehicleId: number;
  vehicleDisplayName: string;
  question: string;
  answer: string;
  grounded: boolean;
  safetyWarning: string | null;
  sources: SourceReference[];
  latencyMs: number;
  timestamp: string;
}

export interface ConversationSummary {
  id: number;
  vehicleId: number;
  vehicleDisplayName: string;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  grounded: boolean;
  safetyWarning: string | null;
  sources: SourceReference[];
  createdAt: string;
}
