import { z } from 'zod';

const text = z.string().trim().min(1).max(160);
const optionalText = z.string().trim().max(500).optional();
const id = z.string().uuid();
const date = z.iso.date();
export const loginSchema = z.object({
  email: z.email().max(254).transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(256),
}).strict();
export const unitSchema = z.object({
  code: z.enum(['g', 'pcs']),
  name: text,
  dimension: z.enum(['MASS', 'COUNT']),
}).strict().refine((v) => v.code === 'g' ? v.dimension === 'MASS' : v.dimension === 'COUNT', 'Satuan dan dimensi tidak sesuai');
export const supplierSchema = z.object({ name: text, contact: optionalText }).strict();
export const itemSchema = z.object({
  sku: text,
  name: text,
  kind: z.enum(['MATERIAL', 'PACKAGING']),
  unitId: id,
}).strict();
export const stockSchema = z.object({
  requestId: id,
  itemId: id,
  supplierId: id.optional(),
  kind: z.enum(['RECEIPT', 'OPENING']),
  quantity: z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,3})?$/).refine((s) => /[1-9]/.test(s), 'Jumlah harus positif'),
  totalCost: z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/),
  batch: text,
  occurredAt: date,
  expiresAt: date.optional(),
  reference: text,
  note: optionalText,
}).strict().refine((v) => v.kind !== 'RECEIPT' || Boolean(v.supplierId), 'Penerimaan membutuhkan supplier')
  .refine((v) => v.kind !== 'OPENING' || !v.supplierId, 'Saldo awal tidak memakai supplier')
  .refine((v) => !v.expiresAt || v.expiresAt >= v.occurredAt, 'Kedaluwarsa sebelum tanggal penerimaan');
