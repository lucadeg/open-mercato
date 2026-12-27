import test from 'node:test'
import assert from 'node:assert/strict'
import { productMaster, cropMaster, businessLines, profile } from '../apps/mercato/src/modules/fikalyndia_operations/lib/master.ts'
import { entities } from '../apps/mercato/src/modules/fikalyndia_operations/ce.ts'

test('commercial reference matches the public business lines', () => {
  assert.equal(productMaster.length,14)
  assert.equal(cropMaster.length,6)
  assert.equal(new Set(productMaster.map(x=>x.code)).size,14)
  assert.equal(new Set(cropMaster.map(x=>x.code)).size,6)
  assert.deepEqual(businessLines.map(x=>x.code),['frutto','pala','serra'])
  assert.deepEqual(['frutto','pala','apicoltura'].map(line=>productMaster.filter(x=>x.line===line).length),[6,7,1])
  assert.equal(productMaster.find(x=>x.code==='biomassa').price_eur,null)
  assert.equal(productMaster.filter(x=>x.alcohol).length,4)
  for(const p of productMaster) {
    assert.ok(p.title && p.format && p.quality && p.description)
    assert.ok(p.price_eur===null ? p.price_status==='quote' : p.price_eur>0 && p.price_status==='indicative')
  }
  for(const c of cropMaster) assert.ok(c.title && c.unit && c.quality && c.price_eur>0)
  assert.equal(profile.currency,'EUR')
  assert.equal(profile.timezone,'Europe/Rome')
})
test('all operational custom entities are restricted, tenant-scoped and well formed',()=>{
  assert.equal(entities.length,10)
  assert.equal(new Set(entities.map(e=>e.id)).size,10)
  for(const e of entities){
    assert.equal(e.global,false)
    assert.equal(e.accessRestricted,true)
    assert.equal(e.showInSidebar,true)
    assert.ok(e.id.startsWith('fikalyndia_operations:'))
    assert.equal(new Set(e.fields.map(x=>x.key)).size,e.fields.length)
    assert.ok(e.fields.find(x=>x.key==='title'&&x.required===true))
  }
})
test('reference seed keys have custom fields',()=>{
  for (const [id,rows] of [['product_reference',productMaster],['crop_reference',cropMaster]]) {
    const fields = entities.find(e=>e.id.endsWith(':'+id)).fields.map(x=>x.key)
    for (const row of rows) for (const key of Object.keys(row)) {
      assert.ok(fields.includes(key),key)
    }
  }
})

import { seedMissingReferences, stableReferenceId } from '../apps/mercato/src/modules/fikalyndia_operations/lib/reference-seed.ts'
import { getDefaultRoleFeatures } from '../apps/mercato/src/modules/fikalyndia_operations/lib/permissions.ts'

test('required, numeric, date and choice field definitions include native server rules', () => {
  for (const entity of entities) {
    for (const field of entity.fields) {
      if (field.required === true) assert.ok(field.validation?.some(rule => rule.rule === 'required'), entity.id + ':' + field.key)
      if (field.kind === 'float') {
        assert.ok(field.validation.some(rule => rule.rule === 'float'))
        assert.ok(field.validation.some(rule => rule.rule === 'gte' && rule.param === 0))
      }
      if (field.kind === 'date') assert.ok(field.validation.some(rule => rule.rule === 'date'))
      if (field.kind === 'select') {
        const rule = field.validation.find(rule => rule.rule === 'regex')
        const pattern = new RegExp(rule.param)
        assert.ok(field.options.every(option => pattern.test(option.value)))
        assert.equal(pattern.test('invalid_value'), false)
        assert.equal(pattern.test(''), false)
      }
    }
  }
})

test('default employee cannot read unrestricted custom records; opt-in readers have only the reference grants', () => {
  const grants = getDefaultRoleFeatures(entities.map(entity => entity.id))
  assert.deepEqual(grants.employee, ['fikalyndia_operations.view'])
  assert.deepEqual(grants.fikalyndia_reference_reader, [
    'fikalyndia_operations.view', 'entities.records.view',
    'entities.records.fikalyndia_operations:product_reference.view',
    'entities.records.fikalyndia_operations:crop_reference.view',
  ])
  assert.equal(grants.admin.filter(grant => grant.endsWith('.manage')).length, 11)
})

test('reference seed creates missing rows only and preserves edits and tombstones', async () => {
  const scope = { tenantId: 'tenant-a', organizationId: 'org-a' }
  const other = { tenantId: 'tenant-b', organizationId: 'org-a' }
  const lists = [{ entityId: 'fikalyndia_operations:product_reference', rows: productMaster }]
  const rows = new Map()
  const storage = {
    exists: async identity => rows.has(identity.recordId),
    create: async record => { assert.ok(!rows.has(record.recordId)); rows.set(record.recordId, { ...record, deleted: false }) },
  }
  assert.deepEqual(await seedMissingReferences(scope, lists, storage), { created: 14, skipped: 0 })
  const id = stableReferenceId(scope.tenantId, scope.organizationId, lists[0].entityId, 'succo')
  const deletedId = stableReferenceId(scope.tenantId, scope.organizationId, lists[0].entityId, 'biomassa')
  assert.equal('price_eur' in rows.get(deletedId).values, false)
  rows.get(id).values.price_eur = 100
  rows.get(deletedId).deleted = true
  assert.deepEqual(await seedMissingReferences(scope, lists, storage), { created: 0, skipped: 14 })
  assert.equal(rows.get(id).values.price_eur, 100)
  assert.equal(rows.get(deletedId).deleted, true)
  assert.deepEqual(await seedMissingReferences(other, lists, storage), { created: 14, skipped: 0 })
  assert.equal(rows.size, 28)
  assert.notEqual(id, stableReferenceId(scope.tenantId, 'org-b', lists[0].entityId, 'succo'))
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
})

test('duplicate seed identifiers and missing scope fail before writes', async () => {
  let writes = 0
  const storage = { exists: async () => false, create: async () => { writes++ } }
  const list = [{ entityId: 'fikalyndia_operations:product_reference', rows: [{ code: 'dup' }, { code: 'dup' }] }]
  await assert.rejects(seedMissingReferences({ tenantId: 't', organizationId: 'o' }, list, storage), /Duplicate reference/)
  await assert.rejects(seedMissingReferences({ tenantId: '', organizationId: 'o' }, [], storage), /tenant and organization/)
  assert.equal(writes, 0)
})
