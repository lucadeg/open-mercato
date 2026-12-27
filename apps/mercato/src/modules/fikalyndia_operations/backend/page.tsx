'use client'
import { Page, PageHeader, PageBody } from '@open-mercato/ui/backend/Page'
import { useT } from '@open-mercato/shared/lib/i18n/context'
import Link from 'next/link'
import Image from 'next/image'
import { businessLines, cropMaster, productMaster, profile } from '../lib/master'

const links = [
  { key: 'crm', href: '/backend/customers/companies', label: 'CRM aziende' },
  { key: 'catalog', href: '/backend/catalog/products', label: 'Catalogo' },
  { key: 'quotes', href: '/backend/sales/quotes', label: 'Preventivi' },
  { key: 'orders', href: '/backend/sales/orders', label: 'Ordini' },
  { key: 'audit', href: '/backend/audit-logs', label: 'Audit' },
] as const

export default function FikalyndiaOperations() {
  const t = useT()
  return <Page>
    <PageHeader title={t('fikalyndia.operations.title','FIKALYNDIA ERP')} description={t('fikalyndia.operations.description','Gestione delle filiere, delle trasformazioni e delle coltivazioni su richiesta.')} />
    <PageBody>
      <section className="flex items-center gap-4 rounded-lg border p-5">
        <Image src="/fikalyndia/brand-icon.webp" alt="FIKALYNDIA" width={72} height={72} />
        <div><h2 className="text-xl font-semibold">FIKALYNDIA</h2><p className="text-sm text-muted-foreground">{t('fikalyndia.operations.tagline','Terra · Frutto · Passione')} — {profile.currency} · {profile.timezone}</p></div>
      </section>
      <h2 className="mt-6 mb-3 text-lg font-semibold">{t('fikalyndia.operations.lines','Filiere aziendali')}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {businessLines.map(line => {
          const count = line.code === 'serra' ? cropMaster.length : productMaster.filter(p=>p.line === line.code).length
          return <section key={line.code} className="rounded-lg border p-4">
            <h3 className="font-semibold">{t('fikalyndia.operations.line.'+line.code,line.label)}</h3>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{count}</p>
            <p className="text-sm text-muted-foreground">{t('fikalyndia.operations.referenceCount','Riferimenti di progetto')}</p>
          </section>
        })}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t('fikalyndia.operations.honey','Apicoltura complementare: 1 riferimento. Il conteggio non rappresenta disponibilità o vendite. I registri operativi sono accessibili dal menu laterale in base alle autorizzazioni.')}</p>
      <h2 className="mt-6 mb-3 text-lg font-semibold">{t('fikalyndia.operations.tools','Gestione commerciale')}</h2>
      <nav className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={t('fikalyndia.operations.tools','Gestione commerciale')}>
        {links.map(link => <Link key={link.key} href={link.href} className="rounded-lg border p-4 font-medium hover:bg-muted focus-visible:outline focus-visible:outline-2">{t('fikalyndia.operations.link.'+link.key,link.label)}</Link>)}
      </nav>
      <h2 className="mt-6 mb-3 text-lg font-semibold">{t('fikalyndia.operations.flow','Ciclo operativo')}</h2>
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {['cultivation','harvest','transformation','quality','recovery','planning'].map((step,i)=><li className="rounded-lg border p-3" key={step}>{i+1}. {t('fikalyndia.operations.step.'+step,step)}</li>)}
      </ol>
    </PageBody>
  </Page>
}
