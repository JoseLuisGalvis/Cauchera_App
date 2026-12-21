import { z } from 'zod';

export const createWithdrawalSchema = z
  .object({
    orderCode: z.string().trim().min(4).max(24).toUpperCase(),
    email: z.string().trim().email().max(191).toLowerCase(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export const adminWithdrawalIdParamsSchema = z
  .object({
    id: z.coerce.number().int().positive(),
  })
  .strict();

export const adminWithdrawalListQuerySchema = z
  .object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const adminWithdrawalUpdateSchema = z
  .object({
    status: z.enum(['APPROVED', 'REJECTED', 'COMPLETED']),
    resolutionNotes: z.string().trim().max(500).optional(),
  })
  .strict();
