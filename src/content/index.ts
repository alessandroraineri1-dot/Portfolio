import en from './en.json';
import it from './it.json';
import { site } from './site';

/** English is the source language: its shape is the type every language must match. */
export type Copy = typeof en;
export type Lang = 'en' | 'it';

export const languages: Lang[] = ['en', 'it'];
export const defaultLang: Lang = 'en';

// If it.json is missing a key that en.json has, this line fails the type check.
const italian: Copy = it;

const copy: Record<Lang, Copy> = { en, it: italian };

export function getCopy(lang: Lang): Copy {
  return copy[lang];
}

/** A string that still has to be written by Alessandro starts with this marker. */
export const PLACEHOLDER_MARK = 'TODO:';

export function isPlaceholder(value: string): boolean {
  return value.trimStart().startsWith(PLACEHOLDER_MARK);
}

/** Unfinished content appears only in drafts (see showDrafts in site.ts). */
export function isShown(value: string): boolean {
  return site.showDrafts || !isPlaceholder(value);
}

export function stripPlaceholder(value: string): string {
  return isPlaceholder(value) ? value.trimStart().slice(PLACEHOLDER_MARK.length).trim() : value;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Copy may wrap a word in *asterisks* to set it in the italic serif.
 * Everything else is escaped, so content files can never inject markup.
 */
export function rich(value: string): string {
  return escapeHtml(value).replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/** The same string without the emphasis markers, for titles and labels. */
export function plain(value: string): string {
  return value.replace(/\*([^*]+)\*/g, '$1');
}
