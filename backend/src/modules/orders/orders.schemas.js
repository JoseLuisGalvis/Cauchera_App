import { z } from 'zod';

export const checkoutSchema = z
  .object({
    locale: z.enum(['es', 'en']).default('es'),
    acceptedTerms: z.literal(true),
    acceptedPrivacy: z.literal(true),
    customer: z
      .object({
        firstName: z.string().trim().min(2).max(80),
        lastName: z.string().trim().min(2).max(80),
        email: z.string().trim().email().max(191).toLowerCase(),
        phone: z.string().trim().min(6).max(40),
        dni: z
          .string()
          .trim()
          .regex(/^[0-9]{6,12}$/, 'DNI must contain between 6 and 12 digits'),
      })
      .strict(),
    items: z
      .array(
        z
          .object({
            productId: z.coerce.number().int().positive(),
            quantity: z.coerce.number().int().positive(),
            expectedUnitPrice: z.coerce.number().positive(),
          })
          .strict()
      )
      .min(1)
      .max(20),
  })
  .strict();

export const publicOrderCodeParamsSchema = z
  .object({
    code: z.string().trim().min(4).max(24),
  })
  .strict();

export const publicOrderTokenQuerySchema = z
  .object({
    token: z.string().trim().min(16).max(128),
  })
  .strict();

export const retryPaymentBodySchema = z
  .object({
    token: z.string().trim().min(16).max(128),
  })
  .strict();

export const adminOrderIdParamsSchema = z
  .object({
    id: z.coerce.number().int().positive(),
  })
  .strict();

const booleanQueryFlag = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((val) => val === true || val === 'true' || val === '1');

export const adminOrderListQuerySchema = z
  .object({
    status: z
      .enum(['PENDING_PAYMENT', 'PAID', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED', 'CANCELLED'])
      .optional(),
    needsAttention: booleanQueryFlag.optional(),
    expiredPickup: booleanQueryFlag.optional(),
    q: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const adminOrderStatusBodySchema = z
  .object({
    status: z.enum(['PREPARING', 'READY_FOR_PICKUP', 'CANCELLED']),
    reason: z.string().trim().max(255).optional(),
  })
  .strict();

export const adminOrderDeliverBodySchema = z
  .object({
    pickupCode: z.string().trim().min(8).max(12),
    dniVerified: z.literal(true),
    notes: z.string().trim().max(255).optional(),
  })
  .strict();

export const adminOrderRefundBodySchema = z
  .object({
    reason: z.string().trim().min(3).max(255),
  })
  .strict();
