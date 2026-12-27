import type { CustomEntitySpec, CustomFieldDefinition } from '@open-mercato/shared/modules/entities'
const requiredRules = (required: boolean): NonNullable<CustomFieldDefinition['validation']> =>
  required ? [{ rule: 'required', message: 'Campo obbligatorio' }] : []
const text = (key: string, label: string, required = false): CustomFieldDefinition => ({
  key, label, kind: 'text', required, indexed: required, filterable: true, formEditable: true,
  ...(required ? { validation: requiredRules(true) } : {}),
})
const memo = (key: string, label: string): CustomFieldDefinition => ({ key, label, kind: 'multiline', editor: 'plain', formEditable: true })
const number = (key: string, label: string, required = false): CustomFieldDefinition => ({
  key, label, kind: 'float', required, filterable: true, formEditable: true,
  validation: [...requiredRules(required), { rule: 'float', message: 'Inserire un numero finito' }, { rule: 'gte', param: 0, message: 'Il valore non può essere negativo' }],
})
const date = (key: string, label: string, required = false): CustomFieldDefinition => ({
  key, label, kind: 'date', required, filterable: true, formEditable: true,
  validation: [...requiredRules(required), { rule: 'date', message: 'Inserire una data valida' }],
})
const choice = (key: string, label: string, options: { value: string; label: string }[], defaultValue?: string): CustomFieldDefinition => {
  // All option identifiers are controlled slugs. The native server validator uses
  // explicit rules, not the UI select's options or the standalone required flag.
  if (!options.length || options.some(option => !/^[a-z0-9_]+$/.test(option.value))) {
    throw new Error('Invalid controlled choice identifier')
  }
  return {
    key, label, kind: 'select', required: true, filterable: true, formEditable: true, options,
    validation: [...requiredRules(true), { rule: 'regex', param: '^(' + options.map(option => option.value).join('|') + ')$', message: 'Selezionare un valore consentito' }],
    ...(defaultValue ? { defaultValue } : {}),
  }
}
const opts = (entries: [string, string][]) => entries.map(([value, label]) => ({value, label}))
const lines = opts([['frutto', 'Frutto'], ['pala', 'Pala'], ['serra', 'Serre dedicate'], ['apicoltura', 'Apicoltura complementare']])
const phase = opts([['planned','Pianificato'],['active','In corso'],['blocked','Sospeso'],['closed','Concluso']])
const release = opts([['pending','In attesa di verifica'],['hold','Bloccato'],['released','Rilasciato'],['rejected','Non conforme']])
const entity = (id: string, label: string, description: string, fields: CustomFieldDefinition[]): CustomEntitySpec => ({
  id: 'fikalyndia_operations:' + id, label, description, labelField: 'title', accessRestricted: true, showInSidebar: true, global: false, fields: [text('title','Denominazione',true), ...fields],
})

export const entities: CustomEntitySpec[] = [
  entity('product_reference','Anagrafiche prodotti FIK','Riferimenti di progetto; non prodotti vendibili automaticamente.',[text('code','Codice prodotto',true),choice('line','Filiera',lines),text('family','Famiglia'),text('format','Formato'),{key:'alcohol',label:'Prodotto alcolico',kind:'boolean',defaultValue:false,filterable:true,formEditable:true},number('price_eur','Prezzo indicativo EUR'),choice('price_status','Stato prezzo',opts([['indicative','Indicativo'],['quote','Su preventivo']]),'indicative'),memo('description','Descrizione'),memo('formulation','Specifica di formulazione'),memo('packaging','Packaging'),memo('quality','Qualità'),memo('tests','Verifiche richieste')]),
  entity('crop_reference','Anagrafiche colture dedicate','Riferimenti agronomici e commerciali per piani a richiesta.',[text('code','Codice coltura',true),text('botanical','Nome botanico'),text('format','Formato'),text('unit','Unità di prezzo'),number('price_eur','Prezzo indicativo EUR, IVA esclusa'),choice('price_status','Stato prezzo',opts([['indicative_ex_vat','Indicativo IVA esclusa']]),'indicative_ex_vat'),memo('variants','Cultivar e varietà'),memo('cycle','Ciclo colturale'),memo('season','Stagionalità'),memo('quality','Requisiti di qualità')]),
  entity('parcel','Appezzamenti e serre','Superficie, sistema colturale e ubicazione di lavoro.',[text('code','Codice appezzamento',true),choice('line','Filiera',lines),text('location','Ubicazione'),number('area_m2','Superficie m²'),text('cultivar','Cultivar'),text('greenhouse_module','Modulo serra'),choice('status','Stato',phase,'planned'),memo('notes','Note agronomiche')]),
  entity('cultivation','Cicli colturali','Pianificazione di semina, trapianto e raccolta.',[text('code','Codice ciclo',true),text('parcel_code','Codice appezzamento',true),text('crop_code','Coltura / cultivar',true),date('planned_start','Avvio previsto'),date('planned_harvest','Raccolta prevista'),number('target_kg','Resa obiettivo kg'),choice('status','Stato',phase,'planned'),memo('protocol','Protocollo colturale e condizioni ambientali')]),
  entity('harvest_lot','Lotti di raccolta','Identità lotto, origine e quantità di materia prima.',[text('code','Codice lotto',true),text('cultivation_code','Codice ciclo',true),text('parcel_code','Appezzamento',true),choice('line','Filiera',lines),date('harvest_date','Data raccolta',true),number('quantity_kg','Peso netto kg',true),choice('release_status','Stato qualità',release,'pending'),memo('notes','Condizioni e osservazioni')]),
  entity('transformation_batch','Lotti di trasformazione','Ordini di lavorazione e legame con materia prima.',[text('code','Codice lotto produzione',true),choice('line','Filiera',lines),text('source_lot_code','Lotto materia prima',true),text('product_code','Codice prodotto',true),text('recipe_version','Versione formula',true),date('production_date','Data produzione'),number('input_kg','Massa in ingresso kg'),number('output_kg','Massa prodotto kg'),number('residue_kg','Massa residui kg'),choice('status','Stato',phase,'planned'),choice('release_status','Stato qualità',release,'pending'),memo('process','Procedura, parametri, resa e deviazioni')]),
  entity('quality_check','Controlli qualità','Campionamenti, esiti documentali e non conformità.',[text('code','Codice controllo',true),text('lot_code','Codice lotto',true),date('sample_date','Data campionamento'),text('method','Metodo / laboratorio'),text('parameter','Parametro',true),text('result','Risultato e unità'),text('limit','Limite / specifica'),choice('release_status','Esito',release,'pending'),memo('corrective_action','Azioni correttive e riferimento evidenze')]),
  entity('material_flow','Bilancio di materia e recupero','Movimenti e destinazioni della biomassa, residui e sottoprodotti.',[text('code','Codice flusso',true),text('source_lot_code','Lotto sorgente',true),date('movement_date','Data movimento'),text('material','Materiale',true),number('quantity_kg','Massa kg',true),choice('destination','Destinazione',opts([['food','Alimentare'],['cosmetics','Cosmetica'],['agronomy','Agronomia'],['biochar','Biochar'],['industrial','Industriale'],['disposal','Gestione residui']]),'industrial'),memo('evidence','Documentazione e destinazione effettiva')]),
  entity('greenhouse_plan','Piani di coltivazione B2B','Pianificazione su esigenze dei ristoratori; non ordini accettati.',[text('code','Codice piano',true),text('crm_reference','Riferimento cliente CRM'),text('crop_code','Coltura richiesta',true),text('unit','Unità richiesta',true),number('quantity','Quantità obiettivo'),text('cadence','Frequenza consegna'),date('target_date','Prima finestra richiesta'),text('quote_reference','Riferimento preventivo'),choice('status','Stato',phase,'planned'),memo('requirements','Cultivar, calibro, raccolta, confezione e requisiti')]),
  entity('work_order','Commesse operative','Programmazione lavori interni e di terzisti.',[text('code','Codice commessa',true),choice('line','Filiera',lines),text('lot_or_cycle','Lotto o ciclo associato'),text('responsible_ref','Riferimento risorsa/fornitore'),date('due_date','Scadenza'),number('planned_hours','Ore previste'),number('actual_hours','Ore consuntive'),number('estimated_cost_eur','Costo previsto EUR'),number('actual_cost_eur','Costo consuntivo EUR'),choice('status','Stato',phase,'planned'),memo('instructions','Specifiche di lavoro e consuntivo')]),
]

export default entities
