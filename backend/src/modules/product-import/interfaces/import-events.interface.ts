// ============================================================
// PRODUCT IMPORT ENGINE — Event Types
// Sprint 2.2 — Enterprise Edition
// ============================================================

export type ImportEventType =
  | 'product.imported'
  | 'product.updated'
  | 'product.skipped'
  | 'product.failed'
  | 'images.downloaded'
  | 'categories.mapped'
  | 'pricing.calculated'
  | 'job.started'
  | 'job.completed'
  | 'job.failed'
  | 'job.cancelled'
  | 'pipeline.step.started'
  | 'pipeline.step.completed'
  | 'pipeline.step.failed';

export interface ImportEvent {
  type: ImportEventType;
  jobId: string;
  itemId?: string;
  productId?: string;
  provider: string;
  userId: string;
  timestamp: Date;
  data: Record<string, unknown>;
}