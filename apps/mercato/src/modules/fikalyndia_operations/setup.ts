import type { ModuleSetupConfig } from '@open-mercato/shared/modules/setup'
import type { DataEngine } from '@open-mercato/shared/lib/data/engine'
import { installCustomEntitiesFromModules } from '@open-mercato/core/modules/entities/lib/install-from-ce'
import { CustomEntityStorage } from '@open-mercato/core/modules/entities/data/entities'
import { entities } from './ce'
import { productMaster, cropMaster } from './lib/master'
import { seedMissingReferences } from './lib/reference-seed'
import { getDefaultRoleFeatures } from './lib/permissions'

const entityIds = entities.map(entity => entity.id)

export const setup: ModuleSetupConfig = {
  defaultRoleFeatures: getDefaultRoleFeatures(entityIds),
  async onTenantCreated({ em, tenantId }) {
    await installCustomEntitiesFromModules(em, null, { entityIds, tenantIds: [tenantId], includeGlobal: false })
  },
  async seedDefaults({ em, container, tenantId, organizationId }) {
    const dataEngine = container.resolve<DataEngine>('dataEngine')
    // This setup is a serialized initialization operation: reference data only.
    await seedMissingReferences({ tenantId, organizationId }, [
      { entityId: 'fikalyndia_operations:product_reference', rows: productMaster },
      { entityId: 'fikalyndia_operations:crop_reference', rows: cropMaster },
    ], {
      // The record may have been deliberately soft-deleted. Existence includes
      // tombstones; no customer or document values are read. Scope is explicit.
      exists: async identity => (await em.count(CustomEntityStorage, {
        entityType: identity.entityId,
        entityId: identity.recordId,
        tenantId: identity.tenantId,
        organizationId: identity.organizationId,
      }, { filters: false })) > 0,
      create: async record => {
        await dataEngine.createCustomEntityRecord({ ...record, notify: false })
      },
    })
  },
}

export default setup
