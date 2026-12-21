import { z } from 'zod';
import { PAGINATION } from '../../config/constants.js';

export const productIdParamSchema = z
  .object({
    productId: z.coerce.number().int().positive(),
  })
  .strict();

export const listInventoryQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    lowStockOnly: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    outOfStockOnly: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGINATION.MAX_LIMIT)
      .default(PAGINATION.DEFAULT_LIMIT),
  })
  .strict();

export const listMovementsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce.number().int().min(1).max(PAGINATION.MAX_LIMIT).default(20),
  })
  .strict();

export const createMovementSchema = z
  .object({
    type: z.enum(['IN', 'OUT', 'ADJUST']),
    quantity: z.coerce
      .number()
      .int()
      .refine((v) => v !== 0, 'Quantity cannot be zero'),
    reason: z.string().trim().min(3).max(255),
  })
  .strict()
  .superRefine((data, ctx) => {
    if ((data.type === 'IN' || data.type === 'OUT') && data.quantity < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: 'Quantity must be positive for IN and OUT movements',
      });
    }
  });

export const updateMinStockSchema = z
  .object({
    minStock: z.coerce.number().int().min(0).max(10000),
  })
  .strict();
