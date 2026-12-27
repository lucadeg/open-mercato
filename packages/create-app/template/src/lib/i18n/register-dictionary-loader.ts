import { registerAppDictionaryLoader, registerLocales } from '@open-mercato/shared/lib/i18n/server'
import type { Locale } from '@open-mercato/shared/lib/i18n/config'
import { registerModules } from '@open-mercato/shared/lib/modules/registry'
import type { Module } from '@open-mercato/shared/modules/registry'
import { loadI18nModules } from '@/.mercato/generated/modules.i18n.loaders.generated'

function registerLoadedLocaleModules(
  localeModules: Module[],
  registrar: typeof registerModules = registerModules,
): void {
  if (localeModules.length > 0) registrar(localeModules)
}

// The app-defined locale is a runtime registration; the shared platform keeps its shipped locale union.
registerLocales(['it'])

async function loadItalianDictionary(): Promise<Record<string, unknown>> {
  const dictionaries = await Promise.all([
    import('../../i18n/fikalyndia-it/api_keys.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/app.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/attachments.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/audit_logs.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/auth.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/business_rules.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/catalog.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/configs.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/currencies.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/customers.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/dashboards.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/data_sync.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/dictionaries.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/directory.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/entities.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/feature_toggles.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/integrations.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/messages.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/notifications.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/onboarding.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/planner.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/query_index.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/resources.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/sales.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/scheduler.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/search.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/staff.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/translations.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/wms.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/workflows.json').then((module) => module.default),
    import('../../i18n/fikalyndia-it/operations.json').then((module) => module.default),
  ])
  return Object.assign({}, ...dictionaries)
}

async function loadAppDictionary(locale: Locale): Promise<Record<string, unknown>> {
  if (String(locale) === 'it') return loadItalianDictionary()
  switch (locale) {
    case 'en':
      return import('../../i18n/en.json').then((module) => module.default)
    case 'pl':
      return import('../../i18n/pl.json').then((module) => module.default)
    case 'es':
      return import('../../i18n/es.json').then((module) => module.default)
    case 'de':
      return import('../../i18n/de.json').then((module) => module.default)
    case 'ko':
      return import('../../i18n/ko.json').then((module) => module.default)
    default:
      return import('../../i18n/en.json').then((module) => module.default)
  }
}

type DictionaryLoaderDependencies = {
  loadLocaleModules?: typeof loadI18nModules
  loadBaseDictionary?: typeof loadAppDictionary
  registerLocaleModules?: typeof registerModules
}

export function createAppDictionaryLoader({
  loadLocaleModules = loadI18nModules,
  loadBaseDictionary = loadAppDictionary,
  registerLocaleModules = registerModules,
}: DictionaryLoaderDependencies = {}) {
  return async (locale: Locale): Promise<Record<string, unknown>> => {
    // The host dictionary supplies Italian overlays. The shared server first layers English,
    // so new upstream keys remain readable without constructing missing generated locales.
    if (String(locale) === 'it') return loadBaseDictionary(locale)
    const [localeModules, appDictionary] = await Promise.all([
      loadLocaleModules(locale),
      loadBaseDictionary(locale),
    ])
    registerLoadedLocaleModules(localeModules, registerLocaleModules)
    return appDictionary
  }
}

registerAppDictionaryLoader(createAppDictionaryLoader())
