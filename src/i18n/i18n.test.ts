import { afterEach, describe, expect, it } from 'vitest';
import { ATTRIBUTE_NAMES, glossary, metatypes, qualities, skills, spells } from '../data';
import catalog from '../data/catalog.json';
import enCatalog from '../data/en/catalog.json';
import enGlossary from '../data/en/glossary.json';
import enNames from '../data/en/names.json';
import { derive } from '../engine/derive';
import { validate } from '../engine/validate';
import { newCharacter } from '../schema/character';
import { code } from './catalog';
import { qualityOptionLabel, spiritLabel } from './data';
import { getLang, setLang } from './lang';

afterEach(() => setLang('pt'));

describe('idiomas', () => {
  it('começa em português nos testes', () => {
    expect(getLang()).toBe('pt');
    expect(ATTRIBUTE_NAMES.body).toBe('Corpo');
  });

  it('toda entrada do livro tem tradução para o inglês', () => {
    for (const skill of skills) expect(enNames.skills, skill.id).toHaveProperty(skill.id);
    for (const spell of spells) expect(enNames.spells, spell.id).toHaveProperty(spell.id);
    for (const quality of qualities) expect(enNames.qualities, quality.id).toHaveProperty(quality.id);
    for (const id of Object.keys(glossary)) expect(enGlossary, id).toHaveProperty(id);
    for (const entry of catalog) expect(enCatalog.items, entry.id).toHaveProperty(entry.id);
  });

  it('troca nomes, códigos e mensagens e volta ao português', () => {
    setLang('en');
    expect(ATTRIBUTE_NAMES.body).toBe('Body');
    expect(metatypes.find((m) => m.id === 'troll')?.name).toBe('Troll');
    expect(spells.find((s) => s.id === 'raio-de-forca')).toMatchObject({ name: 'Powerbolt', range: 'LOS', drain: 'F – 3' });
    expect(glossary['attr:body'].title).toBe('Body');
    expect(spiritLabel('Fogo')).toBe('Fire');
    expect(qualityOptionLabel('imunidade-natural', 'Doença/toxina natural')).toBe('Natural disease/toxin');
    const character = newCharacter();
    expect(validate(character, derive(character)).map((issue) => issue.message)).toContain('Choose a metatype.');

    setLang('pt');
    expect(ATTRIBUTE_NAMES.body).toBe('Corpo');
    expect(spells.find((s) => s.id === 'raio-de-forca')).toMatchObject({ name: 'Raio de Força', range: 'LDV', drain: 'P – 3' });
    expect(glossary['attr:body'].title).toBe('Corpo');
  });

  it('converte os códigos das tabelas de armas', () => {
    setLang('en');
    expect(code('(FOR + 3)F')).toBe('(STR + 3)P');
    expect(code('8A(e)')).toBe('8S(e)');
    expect(code('SA / RJ / RC')).toBe('SA / BF / FA');
    expect(code('15 (p)')).toBe('15 (c)');
    expect(code('6 (ci)')).toBe('6 (cy)');
    expect(code('50 (p) ou 100 (cinto)')).toBe('50 (c) or 100 (belt)');
    setLang('pt');
    expect(code('(FOR + 3)F')).toBe('(FOR + 3)F');
  });
});
