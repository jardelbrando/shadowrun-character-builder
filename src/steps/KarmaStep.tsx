import { ATTRIBUTE_NAMES, CORE_ATTRIBUTES, byId, magicData, skillGroups, skills } from '../data';
import { Term } from '../ui/Term';
import { attributeMax, effectiveSkills, edgeMax, isAwakened, isCaster, isTechnomancer, skillGroupRating, specialMax } from '../engine/derive';
import { spiritLabel, spriteLabel } from '../i18n/data';
import { L } from '../i18n/lang';
import { newId, useCharacter } from '../store';
import { Empty, Meter, NumberField, Panel, Select, Stepper, TextField } from '../ui/primitives';

export function KarmaStep() {
  const { character, edit, derived } = useCharacter();

  const purchased = skills.filter((skill) => (character.skills[skill.id]?.points ?? 0) > 0 || (character.skills[skill.id]?.karmaRanks ?? 0) > 0 || character.awakening.freeSkills.includes(skill.id));
  const buyable = skills.filter((skill) => !purchased.includes(skill));

  const setKarmaRanks = (id: string, value: number) =>
    edit((c) => {
      const current = c.skills[id] ?? { points: 0, karmaRanks: 0, specialization: '', specBy: 'points' as const };
      c.skills[id] = { ...current, karmaRanks: value };
    });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={L('Atributos', 'Attributes')} term="concept:attributes">
          <p className="mb-2 text-sm text-mute">{L('Novo nível x 5 Carma.', 'New rating x 5 Karma.')}</p>
          <ul className="space-y-1">
            {CORE_ATTRIBUTES.map((key) => (
              <li key={key} className="flex items-center justify-between gap-2">
                <Term id={`attr:${key}`}>{ATTRIBUTE_NAMES[key]}</Term>
                <span className="ml-auto font-mono text-sm text-mute">{derived.natural[key]}</span>
                <Stepper label={L(`Carma em ${ATTRIBUTE_NAMES[key]}`, `Karma on ${ATTRIBUTE_NAMES[key]}`)} value={character.attributes[key].karmaRanks} max={attributeMax(character, key) - derived.natural[key] + character.attributes[key].karmaRanks} onChange={(value) => edit((c) => void (c.attributes[key].karmaRanks = value))} />
              </li>
            ))}
            <li className="flex items-center gap-2">
              <Term id="attr:edge" />
              <span className="ml-auto font-mono text-sm text-mute">{derived.edge}</span>
              <Stepper label={L(`Carma em ${ATTRIBUTE_NAMES.edge}`, `Karma on ${ATTRIBUTE_NAMES.edge}`)} value={character.special.edge.karmaRanks} max={edgeMax(character) - derived.edge + character.special.edge.karmaRanks} onChange={(value) => edit((c) => void (c.special.edge.karmaRanks = value))} />
            </li>
            {isAwakened(character) && (
              <li className="flex items-center gap-2">
                <Term id="attr:magic" />
                <span className="ml-auto font-mono text-sm text-mute">{derived.magicNatural}</span>
                <Stepper label={L(`Carma em ${ATTRIBUTE_NAMES.magic}`, `Karma on ${ATTRIBUTE_NAMES.magic}`)} value={character.special.magic.karmaRanks} max={specialMax(character, 'magic') - derived.magicNatural + character.special.magic.karmaRanks} onChange={(value) => edit((c) => void (c.special.magic.karmaRanks = value))} />
              </li>
            )}
            {isTechnomancer(character) && (
              <li className="flex items-center gap-2">
                <Term id="attr:resonance" />
                <span className="ml-auto font-mono text-sm text-mute">{derived.resonanceNatural}</span>
                <Stepper label={L(`Carma em ${ATTRIBUTE_NAMES.resonance}`, `Karma on ${ATTRIBUTE_NAMES.resonance}`)} value={character.special.resonance.karmaRanks} max={specialMax(character, 'resonance') - derived.resonanceNatural + character.special.resonance.karmaRanks} onChange={(value) => edit((c) => void (c.special.resonance.karmaRanks = value))} />
              </li>
            )}
          </ul>
        </Panel>

        <Panel title={L('Balanço de Carma', 'Karma balance')} term="stat:karma">
          <ul className="space-y-0.5 font-mono text-sm">
            <li className="flex justify-between"><span>{L('Inicial', 'Starting')}</span><span>{derived.karma.start}</span></li>
            {derived.karma.lines.filter((line) => line.value !== 0).map((line) => (
              <li key={line.label} className="flex justify-between">
                <span className="text-mute">{line.label}</span>
                <span className={line.value > 0 ? 'text-acid' : 'text-alert'}>{line.value > 0 ? '+' : ''}{line.value}</span>
              </li>
            ))}
            <li className="mt-1 flex justify-between border-t border-line pt-1 text-base">
              <span>{L('Restante (máx. 7 para o jogo)', 'Remaining (max. 7 into play)')}</span>
              <span className={derived.karma.remaining < 0 ? 'text-alert' : 'text-accent'}>{derived.karma.remaining}</span>
            </li>
          </ul>
        </Panel>
      </div>

      <Panel title={L('Perícias', 'Skills')} term="concept:skills" aside={<span className="text-sm text-mute">{L('Ativa: novo nível x 2 · Grupo: x 5 · Especialização: 7', 'Active: new rating x 2 · Group: x 5 · Specialization: 7')}</span>}>
        <ul className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
          {purchased.map((skill) => {
            const entry = character.skills[skill.id];
            const rating = effectiveSkills(character).find((row) => row.id === skill.id)?.rating ?? 0;
            return (
              <li key={skill.id} className="flex items-center gap-2">
                <Term id={`skill:${skill.id}`}>{skill.name}</Term>
                <span className="ml-auto font-mono text-sm text-mute">{rating}</span>
                <Stepper label={L(`Carma em ${skill.name}`, `Karma on ${skill.name}`)} value={entry?.karmaRanks ?? 0} onChange={(value) => setKarmaRanks(skill.id, value)} />
              </li>
            );
          })}
          {skillGroups.filter((group) => skillGroupRating(character, group.id) > 0).map((group) => (
            <li key={group.id} className="flex items-center gap-2">
              <span>{L('Grupo ', '')}<Term id={`group:${group.id}`}>{group.name}</Term>{L('', ' group')}</span>
              <span className="ml-auto font-mono text-sm text-mute">{skillGroupRating(character, group.id)}</span>
              <Stepper label={L(`Carma no grupo ${group.name}`, `Karma on ${group.name} group`)} value={character.skillGroups[group.id]?.karmaRanks ?? 0} onChange={(value) => edit((c) => {
                const current = c.skillGroups[group.id] ?? { points: 0, karmaRanks: 0 };
                c.skillGroups[group.id] = { ...current, karmaRanks: value };
              })} />
            </li>
          ))}
        </ul>
        <div className="mt-3 max-w-xs">
          <Select label={L('Nova perícia', 'New skill')} placeholder={L('Comprar nova perícia', 'Buy a new skill')} value="" options={buyable.map((skill) => ({ value: skill.id, label: skill.name }))} onChange={(value) => setKarmaRanks(value, 1)} />
        </div>
      </Panel>

      <Panel title={L('Contatos', 'Contacts')} term="concept:contacts" aside={<div className="w-52"><Meter label={L('Carma grátis', 'Free Karma')} spent={derived.points.contacts.spent} pool={derived.points.contacts.pool} /></div>}>
        {!character.contacts.length && <Empty>{L('Conexão + Lealdade custam 1 Carma por nível, com máximo de 7 por contato.', 'Connection + Loyalty cost 1 Karma per rating, up to 7 per contact.')}</Empty>}
        <ul className="space-y-2">
          {character.contacts.map((contact, index) => (
            <li key={contact.id} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto_auto_auto]">
              <TextField label={L('Nome', 'Name')} value={contact.name} onChange={(value) => edit((c) => void (c.contacts[index].name = value))} />
              <TextField label={L('Função', 'Role')} value={contact.role} onChange={(value) => edit((c) => void (c.contacts[index].role = value))} />
              <div>
                <div className="label"><Term id="concept:connection" /></div>
                <Stepper label={L('Conexão', 'Connection')} value={contact.connection} min={1} onChange={(value) => edit((c) => void (c.contacts[index].connection = value))} />
              </div>
              <div>
                <div className="label"><Term id="concept:loyalty" /></div>
                <Stepper label={L('Lealdade', 'Loyalty')} value={contact.loyalty} min={1} onChange={(value) => edit((c) => void (c.contacts[index].loyalty = value))} />
              </div>
              <button type="button" className="btn btn-danger" aria-label={`${L('Remover', 'Remove')} ${contact.name || L('contato', 'contact')}`} onClick={() => edit((c) => void c.contacts.splice(index, 1))}>✕</button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn mt-3" onClick={() => edit((c) => void c.contacts.push({ id: newId(), name: '', role: '', connection: 1, loyalty: 1 }))}>+ {L('Contato', 'Contact')}</button>
      </Panel>

      {isCaster(character) && (
        <Panel title={L('Espíritos vinculados', 'Bound spirits')} term="magic:spirits" aside={<span className="text-sm text-mute">{L(`1 Carma por serviço · Poder = Magia (${derived.magic}) · Máx. ${derived.natural.charisma}`, `1 Karma per service · Force = Magic (${derived.magic}) · Max. ${derived.natural.charisma}`)}</span>}>
          <ul className="space-y-2">
            {character.spirits.map((spirit, index) => (
              <li key={spirit.id} className="flex items-center gap-3">
                <div className="flex-1"><Select label={L('Tipo de espírito', 'Spirit type')} value={spirit.type} options={magicData.spiritTypes.map((value) => ({ value, label: spiritLabel(value) }))} onChange={(value) => edit((c) => void (c.spirits[index].type = value))} /></div>
                <Stepper label={L('Serviços', 'Services')} value={spirit.services} min={1} onChange={(value) => edit((c) => void (c.spirits[index].services = value))} />
                <button type="button" className="btn btn-danger" aria-label={L('Remover espírito', 'Remove spirit')} onClick={() => edit((c) => void c.spirits.splice(index, 1))}>✕</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-3" onClick={() => edit((c) => void c.spirits.push({ id: newId(), type: magicData.spiritTypes[0], services: 1 }))}>+ {L('Espírito', 'Spirit')}</button>
        </Panel>
      )}

      {isTechnomancer(character) && (
        <Panel title={L('Sprites registrados', 'Registered sprites')} term="magic:sprites" aside={<span className="text-sm text-mute">{L(`1 Carma por tarefa · Nível = Ressonância (${derived.resonance}) · Máx. ${derived.natural.charisma}`, `1 Karma per task · Level = Resonance (${derived.resonance}) · Max. ${derived.natural.charisma}`)}</span>}>
          <ul className="space-y-2">
            {character.sprites.map((sprite, index) => (
              <li key={sprite.id} className="flex items-center gap-3">
                <div className="flex-1"><Select label={L('Tipo de sprite', 'Sprite type')} value={sprite.type} options={magicData.spriteTypes.map((value) => ({ value, label: spriteLabel(value) }))} onChange={(value) => edit((c) => void (c.sprites[index].type = value))} /></div>
                <Stepper label={L('Tarefas', 'Tasks')} value={sprite.tasks} min={1} onChange={(value) => edit((c) => void (c.sprites[index].tasks = value))} />
                <button type="button" className="btn btn-danger" aria-label={L('Remover sprite', 'Remove sprite')} onClick={() => edit((c) => void c.sprites.splice(index, 1))}>✕</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-3" onClick={() => edit((c) => void c.sprites.push({ id: newId(), type: magicData.spriteTypes[0], tasks: 1 }))}>+ Sprite</button>
        </Panel>
      )}

      {isAwakened(character) && (
        <Panel title={L('Vincular focos', 'Bond foci')} term="magic:foci" aside={<span className="text-sm text-mute">{L('Poder total máx.', 'Total Force max.')} {derived.magicNatural * 2}</span>}>
          <ul className="space-y-2">
            {character.foci.map((focus, index) => (
              <li key={focus.id} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_6rem_auto]">
                <TextField label={L('Nome', 'Name')} value={focus.name} onChange={(value) => edit((c) => void (c.foci[index].name = value))} />
                <Select label={L('Tipo de foco', 'Focus type')} value={focus.type} options={magicData.focusTypes.map((f) => ({ value: f.id, label: `${f.name} (${L('Poder', 'Force')} x ${f.bondMultiplier})` }))} onChange={(value) => edit((c) => void (c.foci[index].type = value))} />
                <NumberField label={L('Poder', 'Force')} min={1} value={focus.force} onChange={(value) => edit((c) => void (c.foci[index].force = value))} />
                <button type="button" className="btn btn-danger" aria-label={`${L('Remover', 'Remove')} ${byId(magicData.focusTypes, focus.type)?.name}`} onClick={() => edit((c) => void c.foci.splice(index, 1))}>✕</button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn mt-3" onClick={() => edit((c) => void c.foci.push({ id: newId(), type: 'weapon', force: 1, name: '' }))}>+ {L('Foco', 'Focus')}</button>
        </Panel>
      )}
    </div>
  );
}
