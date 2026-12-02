// Idioma atual da interface. Fica fora do React para que o motor de regras também traduza suas mensagens.
import { useSyncExternalStore } from 'react';

export type Lang = 'pt' | 'en';
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'pt', label: 'Português (Brasil)', short: 'PT' },
  { id: 'en', label: 'English', short: 'EN' },
];

const STORAGE_KEY = 'sr5-lang';
const listeners = new Set<() => void>();
const beforeChange = new Set<(lang: Lang) => void>();

function initialLang(): Lang {
  // Os testes seguem o livro em português.
  if (import.meta.env?.MODE === 'test') return 'pt';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // Sem armazenamento, decide pelo navegador.
  }
  const browser = typeof navigator === 'undefined' ? 'pt' : navigator.language.toLowerCase();
  return browser.startsWith('pt') ? 'pt' : 'en';
}

let current: Lang = initialLang();

export const getLang = () => current;

/** Escolhe o texto do idioma atual. */
export const L = (pt: string, en: string) => (current === 'en' ? en : pt);

export const locale = () => (current === 'en' ? 'en-US' : 'pt-BR');

/** Registra quem precisa se ajustar antes de a interface redesenhar (dados do livro, catálogo). */
export function onLangChange(callback: (lang: Lang) => void) {
  beforeChange.add(callback);
  callback(current);
}

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // A escolha só dura até recarregar a página.
  }
  for (const callback of beforeChange) callback(lang);
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLang = () => useSyncExternalStore(subscribe, getLang, getLang);
