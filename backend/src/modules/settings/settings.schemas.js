import { z } from 'zod';

export const updateSettingsSchema = z
  .object({
    tradeName: z.string().trim().min(2).max(120),
    legalName: z.string().trim().min(2).max(160),
    cuit: z.string().trim().min(5).max(40),
    address: z.string().trim().min(5).max(255),
    mapsUrl: z.string().trim().url().max(500),
    pickupHoursEs: z.string().trim().min(3).max(255),
    pickupHoursEn: z.string().trim().min(3).max(255),
    phone: z.string().trim().min(5).max(40),
    whatsapp: z.string().trim().min(5).max(40),
    contactEmail: z.string().trim().email().max(191),
    instagramUrl: z.string().trim().url().max(255),
    facebookUrl: z.string().trim().url().max(255),
    maxUnitsPerOrder: z.coerce.number().int().min(1).max(50),
    demoMode: z.boolean(),
  })
  .strict();
