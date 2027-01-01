import { en } from './en'

/**
 * Svenska är källspråk: texten i koden är själva nyckeln. Ett nytt språk läggs till som
 * en ordlista (se en.ts) och en rad i LANGUAGES. Saknas en text visas den på svenska.
 */
export const LANGUAGES = { sv: 'Svenska', en: 'English' } as const
export type Lang = keyof typeof LANGUAGES
const dictionaries: Record<Lang, Record<string, string>> = { sv: {}, en }

let lang: Lang = 'sv'
export const setLang = (l: Lang) => { lang = l }
export const getLang = () => lang

export function t(text: string, vars?: Record<string, string | number>): string {
  const s = dictionaries[lang][text] ?? text
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m)) : s
}
