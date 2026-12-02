import { useState } from 'react';
import { Term } from '../ui/Term';
import {
  AWAKENING_NAMES,
  AWAKENING_TYPES,
  LIMIT_NAMES,
  PHYSICAL_ATTRIBUTES,
  ATTRIBUTE_NAMES,
  SPELL_CATEGORY_NAMES,
  adeptPowers,
  byId,
  complexForms,
  magicData,
  priorities,
  skillGroups,
  skills,
  spells,
} from '../data';
import { setAwakeningType } from '../engine/actions';
import { adeptPowerCost, isAdept, isCaster, isTechnomancer } from '../engine/derive';
import { newId, useCharacter } from '../store';
import { FreeSkillPicker } from './FreeSkillPicker';
import { L } from '../i18n/lang';
import { Choice, Empty, Field, Meter, Panel, Select, Stepper, TextField } from '../ui/primitives';

export function MagicStep() {
  const { character, edit, derived } = useCharacter();
  const level = character.priorities.magicResonance;
  const row = level ? priorities[level].magic : {};
  const option = derived.option;
  const [spellFilter, setSpellFilter] = useState('');

  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);

  return (
    <div className="space-y-4">
      {!level && <Panel><Empty>{L('Escolha a prioridade de Magia ou Ressonância na etapa anterior.', 'Choose the Magic or Resonance priority in the previous step.')}</Empty></Panel>}
      <Panel title={L('Caminho', 'Path')}>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {AWAKENING_TYPES.map((type) => {
            const available = type === 'none' || row[type] !== undefined;
            const grant = row[type];
            return (
              <Choice key={type} selected={character.awakening.type === type} disabled={!available} onClick={() => edit((c) => setAwakeningType(c, type))}>
                <div className="font-display text-xs font-bold"><Term id={`awakening:${type}`} plain>{AWAKENING_NAMES[type]}</Term></div>
                {grant && <div className="font-mono text-xs text-mute">{grant.magic ? `${ATTRIBUTE_NAMES.magic} ${grant.magic}` : `${ATTRIBUTE_NAMES.resonance} ${grant.resonance}`}</div>}
              </Choice>
            );
          })}
        </div>
      </Panel>

      <FreeSkillPicker />

      {character.awakening.type === 'aspected' && (
        <Panel title={L(`Grupo de perícias${option?.skillGroup ? ` em nível ${option.skillGroup.rating}` : ''}`, `Skill group${option?.skillGroup ? ` at rating ${option.skillGroup.rating}` : ''}`)}>
          <div className="grid gap-2 sm:grid-cols-3">
            {magicData.aspectedGroups.map((id) => {
              const group = byId(skillGroups, id)!;
              return (
                <Choice key={id} selected={character.awakening.freeSkillGroup === id} onClick={() => edit((c) => void (c.awakening.freeSkillGroup = id))}>
                  <div className="font-display text-sm font-bold">{group.name}</div>
                  <div className="text-sm text-mute">{group.skills.map((skill) => byId(skills, skill)?.name).join(', ')}</div>
                </Choice>
              );
            })}
          </div>
        </Panel>
      )}

      {(isCaster(character) || isAdept(character)) && (
        <Panel title={L('Tradição e mentor', 'Tradition and mentor')}>
          <div className="grid gap-3 sm:grid-cols-2">
            {isCaster(character) && (
              <Field label={L('Tradição', 'Tradition')} term="magic:tradition">
                <Select label={L('Tradição', 'Tradition')} value={character.awakening.tradition} options={magicData.traditions.map((t) => ({ value: t.id, label: t.name }))} onChange={(value) => edit((c) => void (c.awakening.tradition = value))} />
              </Field>
            )}
            <Field label={L('Espírito mentor', 'Mentor spirit')} term="magic:mentor">
              <Select label={L('Espírito mentor', 'Mentor spirit')} value={character.awakening.mentorSpirit} options={magicData.mentorSpirits.map((m) => ({ value: m.id, label: m.name }))} onChange={(value) => edit((c) => void (c.awakening.mentorSpirit = value))} />
            </Field>
          </div>
          <p className="mt-2 text-sm text-mute">{L('O mentor só vale com a qualidade Espírito Mentor (Etapa 4).', 'The mentor only applies with the Mentor Spirit quality (Step 4).')}</p>
        </Panel>
      )}

      {isCaster(character) && (
        <Panel title={L('Feitiços', 'Spells')} term="magic:spells" aside={<span className="font-mono text-sm text-mute">{L(`${character.spells.length} escolhidos · ${derived.freeSpells} grátis · máx. ${derived.magicNatural * 2}`, `${character.spells.length} chosen · ${derived.freeSpells} free · max. ${derived.magicNatural * 2}`)}</span>}>
          <input className="input mb-3" placeholder={L('Buscar feitiço', 'Search spell')} aria-label={L('Buscar feitiço', 'Search spell')} value={spellFilter} onChange={(event) => setSpellFilter(event.target.value)} />
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {Object.entries(SPELL_CATEGORY_NAMES).map(([category, name]) => {
              const list = spells.filter((spell) => spell.category === category && spell.name.toLowerCase().includes(spellFilter.toLowerCase()));
              if (!list.length) return null;
              return (
                <div key={category}>
                  <h4 className="label mb-1">{name}</h4>
                  <ul className="grid gap-1 md:grid-cols-2">
                    {list.map((spell) => {
                      const selected = character.spells.includes(spell.id);
                      return (
                        <li key={spell.id}>
                          <button type="button" aria-pressed={selected} className={`flex w-full cursor-pointer items-center justify-between gap-2 border px-2 py-1 text-left ${selected ? 'border-accent bg-accent/10' : 'border-line hover:border-mute'}`} onClick={() => edit((c) => void (c.spells = toggle(c.spells, spell.id)))}>
                            <span>{spell.name}</span>
                            <span className="font-mono text-xs whitespace-nowrap text-mute">
                              {spell.type} · {spell.range} · {spell.duration} · {spell.drain}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {isCaster(character) && (
        <Panel title={L('Rituais e preparativos', 'Rituals and preparations')} term="magic:formulae" aside={<button type="button" className="btn" onClick={() => edit((c) => void c.formulae.push({ id: newId(), kind: 'ritual', name: '' }))}>+ {L('Adicionar', 'Add')}</button>}>
          {!character.formulae.length && <Empty>{L('Cada fórmula custa 5 de Carma.', 'Each formula costs 5 Karma.')}</Empty>}
          <ul className="space-y-2">
            {character.formulae.map((formula, index) => (
              <li key={formula.id} className="grid grid-cols-[1fr_11rem_auto] items-end gap-2">
                <TextField label={L('Nome', 'Name')} value={formula.name} onChange={(value) => edit((c) => void (c.formulae[index].name = value))} />
                <Select label={L('Tipo', 'Type')} value={formula.kind} options={[{ value: 'ritual', label: 'Ritual' }, { value: 'preparation', label: L('Preparativo', 'Preparation') }]} onChange={(value) => edit((c) => void (c.formulae[index].kind = value as 'ritual' | 'preparation'))} />
                <button type="button" className="btn btn-danger" aria-label={L('Remover fórmula', 'Remove formula')} onClick={() => edit((c) => void c.formulae.splice(index, 1))}>✕</button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {isTechnomancer(character) && (
        <Panel title={L('Formas complexas', 'Complex forms')} term="magic:complexForms" aside={<span className="font-mono text-sm text-mute">{L(`${character.complexForms.length} escolhidas · ${derived.freeComplexForms} grátis · máx. ${derived.natural.logic}`, `${character.complexForms.length} chosen · ${derived.freeComplexForms} free · max. ${derived.natural.logic}`)}</span>}>
          <ul className="grid gap-1 md:grid-cols-2">
            {complexForms.map((form) => {
              const selected = character.complexForms.includes(form.id);
              return (
                <li key={form.id}>
                  <button type="button" aria-pressed={selected} className={`flex w-full cursor-pointer items-center justify-between gap-2 border px-2 py-1 text-left ${selected ? 'border-accent bg-accent/10' : 'border-line hover:border-mute'}`} onClick={() => edit((c) => void (c.complexForms = toggle(c.complexForms, form.id)))}>
                    <span>{form.name}</span>
                    <span className="font-mono text-xs whitespace-nowrap text-mute">
                      {form.target} · {form.duration} · {L('VE', 'FV')} {form.fade}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {isAdept(character) && (
        <Panel title={L('Poderes de adepto', 'Adept powers')} term="magic:powers" aside={<div className="w-48"><Meter label={L('Pontos de Poder', 'Power Points')} term="magic:powerPoints" spent={derived.points.powerPoints.spent} pool={derived.points.powerPoints.pool} /></div>}>
          {character.awakening.type === 'mysticAdept' && (
            <div className="mb-3 flex items-center gap-3">
              <span className="label">{L('Comprados com Carma (5 cada)', 'Bought with Karma (5 each)')}</span>
              <Stepper label={L('Pontos de Poder comprados', 'Purchased Power Points')} value={character.awakening.powerPointsBought} max={derived.magicNatural} onChange={(value) => edit((c) => void (c.awakening.powerPointsBought = value))} />
            </div>
          )}
          <ul className="grid gap-1 md:grid-cols-2">
            {adeptPowers.map((power) => {
              const index = character.adeptPowers.findIndex((p) => p.id === power.id);
              const entry = character.adeptPowers[index];
              const rated = power.perRating || power.costByRating;
              return (
                <li key={power.id} className={`border px-2 py-1 ${entry ? 'border-accent bg-accent/10' : 'border-line'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <button type="button" aria-pressed={!!entry} className="flex-1 cursor-pointer text-left" onClick={() => edit((c) => {
                      if (entry) c.adeptPowers.splice(index, 1);
                      else c.adeptPowers.push({ id: power.id, rating: 1, choice: '' });
                    })}>
                      {power.name}
                    </button>
                    <span className="font-mono text-xs text-mute">{adeptPowerCost(power.id, entry?.rating ?? 1)} PP</span>
                  </div>
                  {entry && rated && (
                    <div className="mt-1 flex items-center gap-2">
                      <span className="label">{L('Nível', 'Rating')}</span>
                      <Stepper label={L(`Nível de ${power.name}`, `${power.name} rating`)} value={entry.rating} min={1} max={power.maxRating ?? 12} onChange={(value) => edit((c) => void (c.adeptPowers[index].rating = value))} />
                    </div>
                  )}
                  {entry && power.choice && (
                    <div className="mt-1">
                      {power.choice === 'skill' ? (
                        <input className="input" placeholder={L('Perícia', 'Skill')} aria-label={L(`Perícia de ${power.name}`, `${power.name} skill`)} value={entry.choice} onChange={(event) => edit((c) => void (c.adeptPowers[index].choice = event.target.value))} />
                      ) : (
                        <Select
                          label={L(`Escolha de ${power.name}`, `${power.name} choice`)}
                          value={entry.choice}
                          options={
                            power.choice === 'limit'
                              ? Object.entries(LIMIT_NAMES).map(([value, label]) => ({ value, label }))
                              : PHYSICAL_ATTRIBUTES.map((value) => ({ value, label: ATTRIBUTE_NAMES[value] }))
                          }
                          onChange={(value) => edit((c) => void (c.adeptPowers[index].choice = value))}
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}
