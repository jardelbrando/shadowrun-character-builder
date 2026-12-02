// Troca os nomes dos dados do livro pelo idioma escolhido, sem mudar ids nem valores salvos na ficha.
import {
  ATTRIBUTE_NAMES,
  AWAKENING_NAMES,
  LIMIT_NAMES,
  SPELL_CATEGORY_NAMES,
  adeptPowers,
  complexForms,
  gameLevels,
  glossary,
  grades,
  knowledgeCategories,
  lifestyles,
  magicData,
  metatypes,
  programs,
  qualities,
  skillGroups,
  skills,
  spells,
  type GlossaryEntry,
} from '../data';
import megacorpsJson from '../data/megacorps.json';
import en from '../data/en/names.json';
import enGlossary from '../data/en/glossary.json';
import enMegacorps from '../data/en/megacorps.json';
import { getLang, onLangChange, type Lang } from './lang';

type Overlay = Record<string, string>;

/** Guarda o português original de cada campo e devolve uma função que aplica o idioma. */
function swap<T extends object>(target: T, field: keyof T, english: string | undefined | null) {
  const original = target[field];
  return (lang: Lang) => {
    (target as Record<keyof T, unknown>)[field] = lang === 'en' && english != null ? english : original;
  };
}

const appliers: ((lang: Lang) => void)[] = [];
const add = (applier: (lang: Lang) => void) => appliers.push(applier);

const record = (target: Record<string, string>, overlay: Overlay) => {
  for (const key of Object.keys(target)) add(swap(target, key, overlay[key]));
};
const named = (list: { id: string; name: string }[], overlay: Overlay) => {
  for (const item of list) add(swap(item, 'name', overlay[item.id]));
};

record(ATTRIBUTE_NAMES, en.attributes);
record(LIMIT_NAMES as unknown as Record<string, string>, en.limits);
record(AWAKENING_NAMES, en.awakening);
record(SPELL_CATEGORY_NAMES, en.spellCategories);
named(gameLevels, en.gameLevels);
named(knowledgeCategories, en.knowledgeCategories);
named(lifestyles, en.lifestyles);
named(grades, en.grades);
named(magicData.traditions, en.traditions);
named(magicData.focusTypes, en.focusTypes);
named(magicData.mentorSpirits, en.mentorSpirits);
named(skills, en.skills);
named(skillGroups, en.groups);
named(spells, en.spells);
named(complexForms, en.complexForms);
named(adeptPowers, en.adeptPowers);
named(programs, en.programs);

for (const metatype of metatypes) {
  const overlay = (en.metatypes as Record<string, { name: string; racial: string[] }>)[metatype.id];
  add(swap(metatype, 'name', overlay?.name));
  add(swap(metatype, 'racial', overlay?.racial as never));
}

for (const quality of qualities) {
  const overlay = (en.qualities as Record<string, { name: string; summary: string; needsNote?: string }>)[quality.id];
  add(swap(quality, 'name', overlay?.name));
  add(swap(quality, 'summary', overlay?.summary));
  if (quality.needsNote) add(swap(quality, 'needsNote', overlay?.needsNote));
}

// Códigos das tabelas de feitiços e formas complexas.
const SPELL_CODES: Record<string, Overlay> = {
  type: { F: 'P', M: 'M' },
  range: { T: 'T', LDV: 'LOS', 'LDV (A)': 'LOS (A)' },
  damage: { F: 'P', A: 'S' },
};
for (const spell of spells) {
  for (const field of ['type', 'range', 'damage'] as const) {
    const value = spell[field];
    if (value) add(swap(spell, field, SPELL_CODES[field][value]));
  }
  add(swap(spell, 'drain', spell.drain.replace(/^P/, 'F')));
}
for (const form of complexForms) {
  add(swap(form, 'target', (en.complexFormTargets as Overlay)[form.target]));
  add(swap(form, 'fade', form.fade.replace(/^N/, 'L')));
}

// O glossário troca o verbete inteiro, mantendo o valor padrão (perícias sem treino).
const enEntries = enGlossary as Record<string, GlossaryEntry>;
for (const [id, entry] of Object.entries(glossary)) {
  const original = { ...entry };
  add((lang) => {
    const english = enEntries[id];
    const source = lang === 'en' && english ? english : original;
    for (const key of ['title', 'kind', 'body', 'effects', 'specs'] as const) {
      if (source[key] === undefined) delete entry[key];
      else (entry as unknown as Record<string, unknown>)[key] = source[key];
    }
  });
}

// Megacorporações: só os textos mudam.
interface Megacorp { id: string; name: string; slogan: string | null; focus: string; line: string; tag: string }
const enCorps = enMegacorps as Record<string, Partial<Megacorp>>;
for (const corp of megacorpsJson as Megacorp[]) {
  const overlay = enCorps[corp.id] ?? {};
  for (const key of ['name', 'slogan', 'focus', 'line', 'tag'] as const) add(swap(corp, key, overlay[key]));
}

onLangChange((lang) => {
  for (const apply of appliers) apply(lang);
});

/** Tipos de espírito e sprite ficam salvos em português; a tela mostra no idioma atual. */
export const spiritLabel = (value: string) => (getLang() === 'en' ? ((en.spiritTypes as Overlay)[value] ?? value) : value);
export const spriteLabel = (value: string) => (getLang() === 'en' ? ((en.spriteTypes as Overlay)[value] ?? value) : value);

/** Opções de qualidade também ficam salvas em português. */
export function qualityOptionLabel(qualityId: string, value: string) {
  if (getLang() !== 'en') return value;
  const overlay = (en.qualities as Record<string, { options?: Overlay }>)[qualityId];
  return overlay?.options?.[value] ?? value;
}
