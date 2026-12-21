import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { getPool, withTransaction } from '../../config/db.js';
import { ERROR_CODES, UPLOAD_LIMITS } from '../../config/constants.js';
import { AppError } from '../../utils/AppError.js';
import { recordAuditLog } from '../../utils/audit.js';
import { parseTireSearchQuery } from './searchParser.js';
import * as repo from './products.repository.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRootDir = path.resolve(__dirname, '../../../uploads');
const productUploadsDir = path.join(uploadsRootDir, 'products');

function computeAvailability(stock, minStock) {
  if (stock <= 0) return 'OUT_OF_STOCK';
  if (stock <= minStock) return 'LOW_STOCK';
  return 'IN_STOCK';
}

function mapImageRow(row) {
  return {
    id: row.id,
    path: row.path,
    altEs: row.alt_es,
    altEn: row.alt_en,
    sortOrder: row.sort_order,
  };
}

function mapProductRow(row, images = null) {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    brandId: row.brand_id,
    brand: row.brand_name,
    model: row.model,
    width: row.width,
    profile: row.profile,
    rimDiameter: row.rim_diameter,
    loadIndex: row.load_index,
    speedIndex: row.speed_index,
    construction: row.construction,
    application: row.application,
    descriptionEs: row.description_es,
    descriptionEn: row.description_en,
    compatibleVehiclesEs: row.compatible_vehicles_es,
    compatibleVehiclesEn: row.compatible_vehicles_en,
    price: Number(row.price),
    stock: Number(row.stock),
    minStock: Number(row.min_stock),
    availability: computeAvailability(Number(row.stock), Number(row.min_stock)),
    isActive: Boolean(row.is_active),
    isFeatured: Boolean(row.is_featured),
    primaryImagePath: row.primary_image_path || (images?.[0]?.path ?? null),
    ...(images ? { images } : {}),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

function handleDuplicateError(error) {
  if (error?.code === 'ER_DUP_ENTRY') {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'A product with the same SKU or slug already exists'
    );
  }
  throw error;
}

export async function listBrands() {
  return repo.listBrands();
}

export async function listAdminProducts(filters) {
  const { rows, total } = await repo.listAdminProducts(filters);
  return {
    items: rows.map((row) => mapProductRow(row)),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  };
}

export async function getAdminProduct(id) {
  const pool = getPool();
  const row = await repo.findProductById(pool, id);
  if (!row) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product not found');
  }
  const images = await repo.listProductImages(pool, id);
  return mapProductRow(row, images.map(mapImageRow));
}

export async function createProduct(payload, { adminId, ip }) {
  try {
    return await withTransaction(async (conn) => {
      const brand = await repo.findBrandById(conn, payload.brandId);
      if (!brand) {
        throw new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Selected brand does not exist');
      }

      const productId = await repo.insertProduct(conn, payload);
      await repo.insertInventory(conn, {
        productId,
        stock: payload.initialStock,
        minStock: payload.minStock,
      });

      if (payload.initialStock > 0) {
        await conn.execute(
          `INSERT INTO inventory_movements (product_id, type, quantity, reason, admin_id)
           VALUES (?, 'IN', ?, 'Initial stock on product creation', ?)`,
          [productId, payload.initialStock, adminId]
        );
      }

      const createdRow = await repo.findProductById(conn, productId);
      const created = mapProductRow(createdRow, []);

      await recordAuditLog(conn, {
        adminId,
        action: 'PRODUCT_CREATED',
        entity: 'product',
        entityId: productId,
        afterData: created,
        ip,
      });

      return created;
    });
  } catch (error) {
    handleDuplicateError(error);
  }
}

export async function updateProduct(id, payload, { adminId, ip }) {
  try {
    return await withTransaction(async (conn) => {
      const beforeRow = await repo.findProductById(conn, id);
      if (!beforeRow) {
        throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product not found');
      }

      const brand = await repo.findBrandById(conn, payload.brandId);
      if (!brand) {
        throw new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Selected brand does not exist');
      }

      const before = mapProductRow(beforeRow);
      await repo.updateProduct(conn, id, payload);

      const afterRow = await repo.findProductById(conn, id);
      const images = await repo.listProductImages(conn, id);
      const after = mapProductRow(afterRow, images.map(mapImageRow));

      await recordAuditLog(conn, {
        adminId,
        action: 'PRODUCT_UPDATED',
        entity: 'product',
        entityId: id,
        beforeData: before,
        afterData: after,
        ip,
      });

      return after;
    });
  } catch (error) {
    handleDuplicateError(error);
  }
}

export async function toggleProductStatus(id, isActive, { adminId, ip }) {
  return withTransaction(async (conn) => {
    const beforeRow = await repo.findProductById(conn, id);
    if (!beforeRow) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product not found');
    }

    await repo.updateProductStatus(conn, id, isActive);

    await recordAuditLog(conn, {
      adminId,
      action: isActive ? 'PRODUCT_ACTIVATED' : 'PRODUCT_DEACTIVATED',
      entity: 'product',
      entityId: id,
      beforeData: { isActive: Boolean(beforeRow.is_active) },
      afterData: { isActive },
      ip,
    });

    return { id, isActive };
  });
}

export async function uploadProductImage(productId, file, meta, { adminId, ip }) {
  if (!file || !file.buffer) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Image file is required');
  }

  const product = await repo.findProductById(getPool(), productId);
  if (!product) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product not found');
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer).metadata();
  } catch {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      400,
      'Invalid image file: only JPG, PNG, or WebP files are accepted'
    );
  }

  if (!metadata.format || !UPLOAD_LIMITS.ALLOWED_FORMATS.includes(metadata.format)) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      400,
      'Unsupported image format: only JPG, PNG, or WebP files are accepted'
    );
  }

  await fs.mkdir(productUploadsDir, { recursive: true });
  const fileName = `${crypto.randomUUID()}.webp`;
  const diskPath = path.join(productUploadsDir, fileName);
  const publicPath = `/uploads/products/${fileName}`;

  await sharp(file.buffer)
    .rotate()
    .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(diskPath);

  const defaultAlt = `${product.brand_name} ${product.model} ${product.width}/${product.profile} R${product.rim_diameter}`;

  try {
    return await withTransaction(async (conn) => {
      const imageId = await repo.insertProductImage(conn, {
        productId,
        path: publicPath,
        altEs: meta.altEs || defaultAlt,
        altEn: meta.altEn || defaultAlt,
        sortOrder: meta.sortOrder ?? 0,
      });

      const created = {
        id: imageId,
        path: publicPath,
        altEs: meta.altEs || defaultAlt,
        altEn: meta.altEn || defaultAlt,
        sortOrder: meta.sortOrder ?? 0,
      };

      await recordAuditLog(conn, {
        adminId,
        action: 'PRODUCT_IMAGE_UPLOADED',
        entity: 'product_image',
        entityId: imageId,
        afterData: { productId, ...created },
        ip,
      });

      return created;
    });
  } catch (error) {
    await fs.unlink(diskPath).catch(() => {});
    throw error;
  }
}

export async function deleteProductImage(productId, imageId, { adminId, ip }) {
  const deleted = await withTransaction(async (conn) => {
    const existing = await repo.findProductImage(conn, productId, imageId);
    if (!existing) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product image not found');
    }

    await repo.deleteProductImage(conn, imageId);
    await recordAuditLog(conn, {
      adminId,
      action: 'PRODUCT_IMAGE_DELETED',
      entity: 'product_image',
      entityId: imageId,
      beforeData: mapImageRow(existing),
      ip,
    });

    return existing;
  });

  if (deleted.path && deleted.path.startsWith('/uploads/')) {
    const relative = deleted.path.replace(/^\/uploads\//, '');
    const fullPath = path.resolve(uploadsRootDir, relative);
    if (fullPath.startsWith(uploadsRootDir)) {
      await fs.unlink(fullPath).catch(() => {});
    }
  }
}

function mapPublicCardRow(row) {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    brand: row.brand_name,
    model: row.model,
    width: row.width,
    profile: row.profile,
    rimDiameter: row.rim_diameter,
    loadIndex: row.load_index,
    speedIndex: row.speed_index,
    construction: row.construction,
    application: row.application,
    price: Number(row.price),
    stock: Number(row.stock),
    minStock: Number(row.min_stock),
    availability: computeAvailability(Number(row.stock), Number(row.min_stock)),
    primaryImage: row.primary_image_path
      ? {
          path: row.primary_image_path,
          altEs: row.primary_image_alt_es,
          altEn: row.primary_image_alt_en,
        }
      : null,
  };
}

export async function listPublicProducts(query) {
  const parsedSearch = parseTireSearchQuery(query.q);
  const idsList = query.ids
    ? [
        ...new Set(
          query.ids
            .split(',')
            .map((n) => Number(n))
            .filter((n) => n > 0)
        ),
      ].slice(0, 50)
    : null;

  const { rows, total } = await repo.listPublicProducts({
    sizeQuery: parsedSearch.size,
    terms: parsedSearch.terms,
    brand: query.brand,
    model: query.model,
    width: query.width,
    profile: query.profile,
    rim: query.rim,
    inStock: query.inStock,
    featured: query.featured,
    ids: idsList,
    sort: query.sort,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapPublicCardRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getPublicProductBySlug(slug) {
  const row = await repo.findActiveProductBySlug(slug);
  if (!row) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product not found');
  }
  const images = await repo.listProductImages(getPool(), row.id);
  const mappedImages = images.map(mapImageRow);

  return {
    ...mapPublicCardRow({
      ...row,
      primary_image_path: mappedImages[0]?.path || null,
      primary_image_alt_es: mappedImages[0]?.altEs || null,
      primary_image_alt_en: mappedImages[0]?.altEn || null,
    }),
    descriptionEs: row.description_es,
    descriptionEn: row.description_en,
    compatibleVehiclesEs: row.compatible_vehicles_es,
    compatibleVehiclesEn: row.compatible_vehicles_en,
    images: mappedImages,
  };
}

export async function getPublicFilters(query) {
  return repo.getPublicFilters(query);
}
