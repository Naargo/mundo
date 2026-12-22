// Everything Mundo teaches: the languages (worker/languages.ts) and the
// subjects that aren't languages (worker/subjects.ts). Each course has its
// own conversation, map and evidence, keyed by its code (the lang column).
import { DEFAULT_LANG, LANGUAGES, type Language } from './languages'
import { SUBJECTS, type Subject } from './subjects'

export type Course = Language | Subject
export const COURSES: Record<string, Course> = { ...LANGUAGES, ...SUBJECTS }
export const courseOf = (code: string | null | undefined): Course => COURSES[code ?? ''] ?? COURSES[DEFAULT_LANG]
export const isLanguage = (c: Course): c is Language => c.kind === 'language'
