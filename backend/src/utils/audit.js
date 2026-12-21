export async function recordAuditLog(
  executor,
  { adminId, action, entity, entityId, beforeData = null, afterData = null, ip = null }
) {
  await executor.execute(
    `INSERT INTO audit_logs (admin_id, action, entity, entity_id, before_data, after_data, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      adminId,
      action,
      entity,
      String(entityId),
      beforeData === null ? null : JSON.stringify(beforeData),
      afterData === null ? null : JSON.stringify(afterData),
      ip ? String(ip).slice(0, 45) : null,
    ]
  );
}
