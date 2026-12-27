import test from 'node:test'
import assert from 'node:assert/strict'
import { validateValuesAgainstDefs } from '../packages/shared/src/modules/entities/validation'
import { entities } from '../apps/mercato/src/modules/fikalyndia_operations/ce'
import { productMaster, cropMaster } from '../apps/mercato/src/modules/fikalyndia_operations/lib/master'

function defsFor(id: string) {
  const definition = entities.find(entity => entity.id === 'fikalyndia_operations:' + id)
  assert.ok(definition)
  return (definition.fields ?? []).map(field => ({
    key: field.key, kind: field.kind, configJson: { validation: field.validation ?? [] },
  }))
}
test('native server validator accepts all twenty approved reference rows', () => {
  for (const [id, rows] of [
    ['product_reference', productMaster],
    ['crop_reference', cropMaster],
  ] as const) {
    for (const row of rows) {
      const result = validateValuesAgainstDefs({ ...row }, defsFor(id), { rejectUndeclaredKeys: true })
      assert.deepEqual(result.fieldErrors, {}, id + ':' + row.code)
      assert.equal(result.ok, true)
    }
  }
})
test('native validator rejects omitted required fields and forged select values', () => {
  const result = validateValuesAgainstDefs({ title: 'Raccolta', code: 'L1', line: 'invalid', quality: 'injected' }, defsFor('harvest_lot'), { rejectUndeclaredKeys: true })
  assert.equal(result.ok, false)
  for (const field of ['cf_cultivation_code', 'cf_parcel_code', 'cf_line', 'cf_harvest_date', 'cf_quantity_kg', 'cf_release_status', 'cf_quality']) {
    assert.ok(result.fieldErrors[field], field)
  }
})
test('native validator rejects invalid dates, non-finite quantities, negative quantities and invalid release states', () => {
  const input = {
    title: 'Raccolta', code: 'L1', cultivation_code: 'C1', parcel_code: 'P1',
    line: 'frutto', harvest_date: 'not-a-date', quantity_kg: '-1', release_status: 'approved_without_check',
  }
  const defs = defsFor('harvest_lot')
  const result = validateValuesAgainstDefs(input, defs, { rejectUndeclaredKeys: true })
  assert.equal(result.ok, false)
  for (const field of ['cf_harvest_date', 'cf_quantity_kg', 'cf_release_status']) assert.ok(result.fieldErrors[field], field)
  const invalidNumber = validateValuesAgainstDefs({ ...input, quantity_kg: 'Infinity' }, defs)
  assert.ok(invalidNumber.fieldErrors.cf_quantity_kg)
  const valid = validateValuesAgainstDefs({ ...input, quantity_kg: 12.5, harvest_date: '2026-10-01', release_status: 'pending' }, defs)
  assert.equal(valid.ok, true)
})
