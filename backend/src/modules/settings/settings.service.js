import { withTransaction } from '../../config/db.js';
import { BUSINESS_DEFAULTS } from '../../config/constants.js';
import { recordAuditLog } from '../../utils/audit.js';
import * as repo from './settings.repository.js';

const KEY_TO_PROP = {
  trade_name: 'tradeName',
  legal_name: 'legalName',
  cuit: 'cuit',
  address: 'address',
  maps_url: 'mapsUrl',
  pickup_hours_es: 'pickupHoursEs',
  pickup_hours_en: 'pickupHoursEn',
  phone: 'phone',
  whatsapp: 'whatsapp',
  contact_email: 'contactEmail',
  instagram_url: 'instagramUrl',
  facebook_url: 'facebookUrl',
  max_units_per_order: 'maxUnitsPerOrder',
  demo_mode: 'demoMode',
};

const PROP_TO_KEY = Object.fromEntries(Object.entries(KEY_TO_PROP).map(([k, v]) => [v, k]));

function mapRowsToSettings(rows) {
  const raw = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
  return {
    tradeName: raw.trade_name || 'Mi Caucho',
    legalName: raw.legal_name || '',
    cuit: raw.cuit || '',
    address: raw.address || '',
    mapsUrl: raw.maps_url || '',
    pickupHoursEs: raw.pickup_hours_es || '',
    pickupHoursEn: raw.pickup_hours_en || '',
    phone: raw.phone || '',
    whatsapp: raw.whatsapp || '',
    contactEmail: raw.contact_email || '',
    instagramUrl: raw.instagram_url || '',
    facebookUrl: raw.facebook_url || '',
    maxUnitsPerOrder: Number(raw.max_units_per_order || BUSINESS_DEFAULTS.MAX_UNITS_PER_ORDER),
    demoMode: raw.demo_mode !== 'false',
  };
}

export async function getPublicSettings() {
  const rows = await repo.getAllSettings();
  return mapRowsToSettings(rows.filter((r) => Boolean(r.is_public)));
}

export async function getAdminSettings() {
  const rows = await repo.getAllSettings();
  return mapRowsToSettings(rows);
}

export async function updateAdminSettings(payload, { adminId, ip }) {
  return withTransaction(async (conn) => {
    const beforeRows = await repo.getAllSettings(conn);
    const before = mapRowsToSettings(beforeRows);

    for (const [prop, value] of Object.entries(payload)) {
      const dbKey = PROP_TO_KEY[prop];
      if (dbKey) {
        await repo.upsertSetting(conn, dbKey, value, 1);
      }
    }

    const afterRows = await repo.getAllSettings(conn);
    const after = mapRowsToSettings(afterRows);

    await recordAuditLog(conn, {
      adminId,
      action: 'SETTINGS_UPDATED',
      entity: 'business_settings',
      entityId: 'global',
      beforeData: before,
      afterData: after,
      ip,
    });

    return after;
  });
}

export async function getDashboard() {
  return repo.getDashboardMetrics();
}
