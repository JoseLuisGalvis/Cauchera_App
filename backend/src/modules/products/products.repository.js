import { toSqlInt } from '../../utils/sqlPagination.js';
import { getPool } from '../../config/db.js';

export async function listBrands() {
  const [rows] = await getPool().query('SELECT id, name FROM brands ORDER BY name ASC');
  return rows;
}

export async function findBrandById(executor, brandId) {
  const [rows] = await executor.execute('SELECT id, name FROM brands WHERE id = ? LIMIT 1', [
    brandId,
  ]);
  return rows[0] || null;
}

export async function listAdminProducts({ q, isActive, page, limit }) {
  const pool = getPool();
  const where = [];
  const params = [];

  if (typeof isActive === 'boolean') {
    where.push('p.is_active = ?');
    params.push(isActive ? 1 : 0);
  }

  if (q) {
    const like = `%${q}%`;
    where.push(
      '(p.sku LIKE ? OR p.model LIKE ? OR b.name LIKE ? OR CONCAT(p.width, "/", p.profile, " R", p.rim_diameter) LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const [[countRow]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.execute(
    `SELECT
       p.id, p.sku, p.slug, p.brand_id, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index,
       p.construction, p.application, p.description_es, p.description_en,
       p.compatible_vehicles_es, p.compatible_vehicles_en, p.price,
       p.is_active, p.is_featured, p.created_at, p.updated_at,
       i.stock, i.min_stock,
       (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image_path
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     ${whereClause}
     ORDER BY p.id DESC
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [...params]
  );

  return { rows, total: Number(countRow.total) };
}

export async function findProductById(executor, id) {
  const [rows] = await executor.execute(
    `SELECT
       p.id, p.sku, p.slug, p.brand_id, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index,
       p.construction, p.application, p.description_es, p.description_en,
       p.compatible_vehicles_es, p.compatible_vehicles_en, p.price,
       p.is_active, p.is_featured, p.created_at, p.updated_at,
       i.stock, i.min_stock
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function listProductImages(executor, productId) {
  const [rows] = await executor.execute(
    `SELECT id, product_id, path, alt_es, alt_en, sort_order
     FROM product_images
     WHERE product_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [productId]
  );
  return rows;
}

export async function insertProduct(executor, data) {
  const [result] = await executor.execute(
    `INSERT INTO products (
       sku, slug, brand_id, model, width, profile, rim_diameter,
       load_index, speed_index, construction, application,
       description_es, description_en, compatible_vehicles_es, compatible_vehicles_en,
       price, is_active, is_featured
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      data.sku,
      data.slug,
      data.brandId,
      data.model,
      data.width,
      data.profile,
      data.rimDiameter,
      data.loadIndex,
      data.speedIndex,
      data.construction,
      data.application,
      data.descriptionEs,
      data.descriptionEn,
      data.compatibleVehiclesEs || null,
      data.compatibleVehiclesEn || null,
      data.price,
      data.isFeatured ? 1 : 0,
    ]
  );
  return result.insertId;
}

export async function insertInventory(executor, { productId, stock, minStock }) {
  await executor.execute('INSERT INTO inventory (product_id, stock, min_stock) VALUES (?, ?, ?)', [
    productId,
    stock,
    minStock,
  ]);
}

export async function updateProduct(executor, id, data) {
  await executor.execute(
    `UPDATE products
     SET sku = ?, slug = ?, brand_id = ?, model = ?, width = ?, profile = ?, rim_diameter = ?,
         load_index = ?, speed_index = ?, construction = ?, application = ?,
         description_es = ?, description_en = ?, compatible_vehicles_es = ?, compatible_vehicles_en = ?,
         price = ?, is_featured = ?
     WHERE id = ?`,
    [
      data.sku,
      data.slug,
      data.brandId,
      data.model,
      data.width,
      data.profile,
      data.rimDiameter,
      data.loadIndex,
      data.speedIndex,
      data.construction,
      data.application,
      data.descriptionEs,
      data.descriptionEn,
      data.compatibleVehiclesEs || null,
      data.compatibleVehiclesEn || null,
      data.price,
      data.isFeatured ? 1 : 0,
      id,
    ]
  );
}

export async function updateProductStatus(executor, id, isActive) {
  await executor.execute('UPDATE products SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
}

export async function insertProductImage(executor, { productId, path, altEs, altEn, sortOrder }) {
  const [result] = await executor.execute(
    `INSERT INTO product_images (product_id, path, alt_es, alt_en, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
    [productId, path, altEs, altEn, sortOrder]
  );
  return result.insertId;
}

export async function findProductImage(executor, productId, imageId) {
  const [rows] = await executor.execute(
    'SELECT id, product_id, path, alt_es, alt_en, sort_order FROM product_images WHERE id = ? AND product_id = ? LIMIT 1',
    [imageId, productId]
  );
  return rows[0] || null;
}

export async function deleteProductImage(executor, imageId) {
  await executor.execute('DELETE FROM product_images WHERE id = ?', [imageId]);
}

const SORT_SQL = {
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id ASC',
  newest: 'p.is_featured DESC, p.id ASC',
};

export async function listPublicProducts({
  sizeQuery,
  terms,
  brand,
  model,
  width,
  profile,
  rim,
  inStock,
  featured,
  ids,
  sort,
  page,
  limit,
}) {
  const pool = getPool();
  const where = ['p.is_active = 1'];
  const params = [];

  if (brand) {
    where.push('b.name = ?');
    params.push(brand);
  }
  if (model) {
    where.push('p.model = ?');
    params.push(model);
  }

  const effectiveWidth = width ?? sizeQuery?.width;
  const effectiveProfile = profile ?? sizeQuery?.profile;
  const effectiveRim = rim ?? sizeQuery?.rim;

  if (effectiveWidth) {
    where.push('p.width = ?');
    params.push(effectiveWidth);
  }
  if (effectiveProfile) {
    where.push('p.profile = ?');
    params.push(effectiveProfile);
  }
  if (effectiveRim) {
    where.push('p.rim_diameter = ?');
    params.push(effectiveRim);
  }
  if (inStock) {
    where.push('i.stock > 0');
  }
  if (featured) {
    where.push('p.is_featured = 1');
  }
  if (ids && ids.length > 0) {
    where.push(`p.id IN (${ids.map(() => '?').join(', ')})`);
    params.push(...ids);
  }

  for (const term of terms || []) {
    const like = `%${term}%`;
    where.push(
      `(b.name LIKE ? OR p.model LIKE ? OR p.sku LIKE ? OR p.application LIKE ? OR CONCAT(p.width, '/', p.profile, ' R', p.rim_diameter, ' ', p.load_index, p.speed_index) LIKE ?)`
    );
    params.push(like, like, like, like, like);
  }

  const whereClause = `WHERE ${where.join(' AND ')}`;
  const orderBy = SORT_SQL[sort] || SORT_SQL.newest;
  const offset = (page - 1) * limit;

  const [[countRow]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.execute(
    `SELECT
       p.id, p.sku, p.slug, p.brand_id, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index,
       p.construction, p.application, p.description_es, p.description_en,
       p.compatible_vehicles_es, p.compatible_vehicles_en, p.price,
       p.is_active, p.is_featured, p.created_at, p.updated_at,
       i.stock, i.min_stock,
       (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image_path,
       (SELECT pi.alt_es FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image_alt_es,
       (SELECT pi.alt_en FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image_alt_en
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [...params]
  );

  return { rows, total: Number(countRow.total) };
}

export async function findActiveProductBySlug(slug) {
  const [rows] = await getPool().execute(
    `SELECT
       p.id, p.sku, p.slug, p.brand_id, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index,
       p.construction, p.application, p.description_es, p.description_en,
       p.compatible_vehicles_es, p.compatible_vehicles_en, p.price,
       p.is_active, p.is_featured, p.created_at, p.updated_at,
       i.stock, i.min_stock
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     WHERE p.slug = ? AND p.is_active = 1
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

export async function getPublicFilters({ brand, width, profile }) {
  const pool = getPool();

  const [brandRows] = await pool.query(
    `SELECT DISTINCT b.name
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     WHERE p.is_active = 1
     ORDER BY b.name ASC`
  );

  const modelParams = [];
  let modelWhere = 'WHERE p.is_active = 1';
  if (brand) {
    modelWhere += ' AND b.name = ?';
    modelParams.push(brand);
  }
  const [modelRows] = await pool.execute(
    `SELECT DISTINCT p.model
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     ${modelWhere}
     ORDER BY p.model ASC`,
    modelParams
  );

  const [widthRows] = await pool.query(
    'SELECT DISTINCT width FROM products WHERE is_active = 1 ORDER BY width ASC'
  );

  const profileParams = [];
  let profileWhere = 'WHERE is_active = 1';
  if (width) {
    profileWhere += ' AND width = ?';
    profileParams.push(width);
  }
  const [profileRows] = await pool.execute(
    `SELECT DISTINCT profile FROM products ${profileWhere} ORDER BY profile ASC`,
    profileParams
  );

  const rimParams = [];
  let rimWhere = 'WHERE is_active = 1';
  if (width) {
    rimWhere += ' AND width = ?';
    rimParams.push(width);
  }
  if (profile) {
    rimWhere += ' AND profile = ?';
    rimParams.push(profile);
  }
  const [rimRows] = await pool.execute(
    `SELECT DISTINCT rim_diameter FROM products ${rimWhere} ORDER BY rim_diameter ASC`,
    rimParams
  );

  return {
    brands: brandRows.map((r) => r.name),
    models: modelRows.map((r) => r.model),
    widths: widthRows.map((r) => Number(r.width)),
    profiles: profileRows.map((r) => Number(r.profile)),
    rims: rimRows.map((r) => Number(r.rim_diameter)),
  };
}
