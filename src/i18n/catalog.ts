// O catálogo fica salvo em português; a tela lê nomes e resumos no idioma atual.
import type { CatalogEntry, CatalogWeapon } from '../engine/catalog';
import type { GearItem } from '../schema/character';
import { getLang } from './lang';

interface CatalogOverlay {
  sections: Record<string, string>;
  items: Record<string, { name: string; desc: string; note?: string }>;
}

let overlay: CatalogOverlay | null = null;
let loading: Promise<void> | null = null;

/** Baixa a tradução do catálogo junto com ele, só quando o inglês está ativo. */
export function loadCatalogOverlay() {
  if (overlay || getLang() !== 'en') return Promise.resolve();
  loading ??= import('../data/en/catalog.json').then((module) => {
    overlay = module.default as CatalogOverlay;
  });
  return loading;
}

const english = () => (getLang() === 'en' ? overlay : null);

export const entryName = (entry: Pick<CatalogEntry, 'id' | 'name'>) => english()?.items[entry.id]?.name ?? entry.name;
export const entryDesc = (entry: CatalogEntry) => english()?.items[entry.id]?.desc ?? entry.desc;
export const entryNote = (entry: CatalogEntry) => (entry.note ? (english()?.items[entry.id]?.note ?? entry.note) : undefined);
export const sectionName = (section: string) => english()?.sections[section] ?? section;

/** Nome do item comprado: itens do catálogo seguem o idioma; itens próprios mantêm o que foi digitado. */
export const gearName = (item: Pick<GearItem, 'catalogId' | 'name'>) =>
  (item.catalogId && english()?.items[item.catalogId]?.name) || item.name;

const MOUNTS: Record<string, string> = { 'Sobre o cano': 'Top', 'Sob o cano': 'Under', 'Sobre ou Sob o cano': 'Top or Under', Cano: 'Barrel' };
export const mountName = (mount: string) => (getLang() === 'en' ? (MOUNTS[mount] ?? mount) : mount);

const WORDS: [RegExp, string][] = [
  [/conforme Droga\/Toxina/g, 'as Drug/Toxin'],
  [/Conforme químico/g, 'As chemical'],
  [/Mís-?sil/g, 'Missile'],
  [/Granada/g, 'Grenade'],
  [/Químico/g, 'Chemical'],
  [/Especial/g, 'Special'],
  [/Físico/g, 'Physical'],
  [/Nível/g, 'Rating'],
  [/de Raio/g, 'Radius'],
  [/\(Fogo\)/g, '(Fire)'],
  [/ ou /g, ' or '],
  [/\(cinto\)/g, '(belt)'],
  [/FOR/g, 'STR'],
];

/** Converte os códigos das tabelas de armas: FOR, F/A, TS/SA/RJ/RC, (p)/(pi)/(ci)/(cf)... */
export function code(value: string) {
  if (getLang() !== 'en' || !value) return value;
  let text = value;
  for (const [pattern, replacement] of WORDS) text = text.replace(pattern, replacement);
  return text
    .replace(/(\d|\))F\b/g, '$1P')
    .replace(/(\d|\))A\b/g, '$1S')
    .replace(/\bTS\b/g, 'SS')
    .replace(/\bRJ\b/g, 'BF')
    .replace(/\bRC\b/g, 'FA')
    .replace(/\((pi|ci|cf|p)\)/g, (_, ammo: string) => `(${AMMO[ammo]})`);
}

const AMMO: Record<string, string> = { pi: 'm', ci: 'cy', cf: 'ml', p: 'c' };

export const weaponCodes = (weapon: CatalogWeapon) => ({
  ...weapon,
  acc: code(weapon.acc),
  dv: code(weapon.dv),
  ap: code(weapon.ap),
  mode: weapon.mode && code(weapon.mode),
  ammo: weapon.ammo && code(weapon.ammo),
});

/** Restrição do livro: R (restrito) e P (proibido, "F" de forbidden em inglês). */
export const restrictionCode = (value: string) => (getLang() === 'en' && value === 'P' ? 'F' : value);

/** Indica se o catálogo já pode ser mostrado no idioma atual. */
export const catalogOverlayReady = () => getLang() !== 'en' || overlay !== null;
