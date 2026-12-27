const moduleView = 'fikalyndia_operations.view'

export function getDefaultRoleFeatures(entityIds: readonly string[]) {
  const recordGrants = entityIds.flatMap(id => [`entities.records.${id}.view`, `entities.records.${id}.manage`])
  const referenceGrants = entityIds
    .filter(id => id === 'fikalyndia_operations:product_reference' || id === 'fikalyndia_operations:crop_reference')
    .map(id => `entities.records.${id}.view`)
  const adminGrants = [moduleView, 'entities.records.view', 'entities.records.manage', ...recordGrants]
  return {
    superadmin: [...adminGrants],
    admin: [...adminGrants],
    // Coarse records.view also opens unrestricted custom entities in this tenant.
    // Do not widen the default employee role. An administrator may explicitly create
    // and assign the opt-in role after reviewing all unrestricted entity definitions.
    employee: [moduleView],
    fikalyndia_reference_reader: [moduleView, 'entities.records.view', ...referenceGrants],
  }
}
