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
