import { z } from 'zod';
import { PAGINATION } from '../../config/constants.js';

export const numericIdParamSchema = z
  .object({
    id: z.coerce.number().int().positive(),
  })
  .strict();

export const imageDeleteParamSchema = z
  .object({
    id: z.coerce.number().int().positive(),
    imageId: z.coerce.number().int().positive(),
  })
  .strict();

export const adminListProductsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    isActive: z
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

const baseProductFields = {
  sku: z.string().trim().min(2).max(64),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(191)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  brandId: z.coerce.number().int().positive(),
  model: z.string().trim().min(1).max(120),
  width: z.coerce.number().int().min(100).max(400),
  profile: z.coerce.number().int().min(20).max(95),
  rimDiameter: z.coerce.number().int().min(10).max(26),
  loadIndex: z.string().trim().min(1).max(10),
  speedIndex: z.string().trim().min(1).max(5).toUpperCase(),
  construction: z.string().trim().min(1).max(20).default('R'),
  application: z.string().trim().min(2).max(80),
  descriptionEs: z.string().trim().min(5).max(3000),
  descriptionEn: z.string().trim().min(5).max(3000),
  compatibleVehiclesEs: z.string().trim().max(2000).nullable().optional(),
  compatibleVehiclesEn: z.string().trim().max(2000).nullable().optional(),
  price: z.coerce.number().positive(),
  isFeatured: z.boolean().default(false),
};

export const createProductSchema = z
  .object({
    ...baseProductFields,
    initialStock: z.coerce.number().int().min(0).default(0),
    minStock: z.coerce.number().int().min(0).default(4),
  })
  .strict();

export const updateProductSchema = z
  .object({
    ...baseProductFields,
  })
  .strict();

export const toggleStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const imageMetaSchema = z
  .object({
    altEs: z.string().trim().min(1).max(200).optional(),
    altEn: z.string().trim().min(1).max(200).optional(),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .strict();

export const publicListProductsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    brand: z.string().trim().max(100).optional(),
    model: z.string().trim().max(120).optional(),
    width: z.coerce.number().int().min(100).max(400).optional(),
    profile: z.coerce.number().int().min(20).max(95).optional(),
    rim: z.coerce.number().int().min(10).max(26).optional(),
    inStock: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    featured: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    ids: z
      .string()
      .trim()
      .regex(/^\d+(,\d+)*$/, 'ids must be a comma-separated list of positive integers')
      .optional(),
    sort: z.enum(['price_asc', 'price_desc', 'newest']).default('newest'),
    page: z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGINATION.MAX_LIMIT)
      .default(PAGINATION.DEFAULT_LIMIT),
  })
  .strict();

export const slugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(191)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  })
  .strict();

export const publicFiltersQuerySchema = z
  .object({
    brand: z.string().trim().max(100).optional(),
    width: z.coerce.number().int().min(100).max(400).optional(),
    profile: z.coerce.number().int().min(20).max(95).optional(),
  })
  .strict();
