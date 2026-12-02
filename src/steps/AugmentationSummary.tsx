import { useMemo } from 'react';
import { motion } from 'motion/react';
import { ATTRIBUTE_NAMES, CORE_ATTRIBUTES } from '../data';
import { derive, isAwakened, isTechnomancer } from '../engine/derive';
import { useCharacter } from '../store';
import { Panel } from '../ui/primitives';
import { Term } from '../ui/Term';
import { L } from '../i18n/lang';

interface Row {
  term: string;
  label: string;
  before: string | number;
  after: string | number;
}

function Line({ term, label, before, after }: Row) {
  const changed = before !== after;
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/60 py-0.5">
      <span className={changed ? '' : 'text-mute'}><Term id={term}>{label}</Term></span>
      <span className="font-mono text-sm">
        {changed && <><span className="text-mute">{before}</span><span aria-hidden="true" className="text-accent"> ▸ </span></>}
        <motion.span key={String(after)} initial={{ color: '#ff3131' }} animate={{ color: changed ? '#b6ff2e' : '#f2e9e6' }}>{after}</motion.span>
      </span>
    </div>
  );
}

/** Compara o personagem sem ampliações com o personagem atual. */
export function AugmentationSummary() {
  const { character, derived: after } = useCharacter();
  const before = useMemo(
    () => derive({ ...character, gear: character.gear.filter((item) => !item.augType && !(item.parentId && character.gear.find((p) => p.id === item.parentId)?.augType)) }),
    [character],
  );
  const initiative = (d: typeof after) => `${d.initiative.value} + ${d.initiative.dice}D6`;
  const limit = (d: typeof after, key: keyof typeof after.limits) => d.limits[key] + d.limitBonus[key];

  const left: Row[] = [
    { term: 'attr:essence', label: L('Essência', 'Essence'), before: before.essence.toFixed(2), after: after.essence.toFixed(2) },
    ...(isAwakened(character) ? [{ term: 'attr:magic', label: ATTRIBUTE_NAMES.magic, before: before.magic, after: after.magic }] : []),
    ...(isTechnomancer(character) ? [{ term: 'attr:resonance', label: ATTRIBUTE_NAMES.resonance, before: before.resonance, after: after.resonance }] : []),
    ...CORE_ATTRIBUTES.map((key) => ({ term: `attr:${key}`, label: ATTRIBUTE_NAMES[key], before: before.augmented[key], after: after.augmented[key] })),
  ];
  const right: Row[] = [
    { term: 'stat:initiative', label: L('Iniciativa', 'Initiative'), before: initiative(before), after: initiative(after) },
    { term: 'stat:limit-physical', label: L('Limite Físico', 'Physical Limit'), before: limit(before, 'physical'), after: limit(after, 'physical') },
    { term: 'stat:limit-mental', label: L('Limite Mental', 'Mental Limit'), before: limit(before, 'mental'), after: limit(after, 'mental') },
    { term: 'stat:limit-social', label: L('Limite Social', 'Social Limit'), before: limit(before, 'social'), after: limit(after, 'social') },
    { term: 'stat:monitor-physical', label: L('Monitor Físico', 'Physical Monitor'), before: before.monitors.physical, after: after.monitors.physical },
    { term: 'stat:monitor-stun', label: L('Monitor de Atordoamento', 'Stun Monitor'), before: before.monitors.stun, after: after.monitors.stun },
    { term: 'stat:overflow', label: L('Caixas em Excesso', 'Overflow boxes'), before: before.monitors.overflow, after: after.monitors.overflow },
    { term: 'stat:armor', label: L('Armadura', 'Armor'), before: before.armor, after: after.armor },
    { term: 'stat:composure', label: L('Compostura', 'Composure'), before: before.composure, after: after.composure },
    { term: 'stat:memory', label: L('Memória', 'Memory'), before: before.memory, after: after.memory },
  ];

  return (
    <Panel title={L('Novos cálculos', 'New calculations')} aside={<span className="text-sm text-mute">{L('Sem ampliações ▸ com ampliações', 'Without augmentations ▸ with augmentations')}</span>}>
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>{left.map((row) => <Line key={row.label} {...row} />)}</div>
        <div>{right.map((row) => <Line key={row.label} {...row} />)}</div>
      </div>
      {after.essencePenalty > 0 && (isAwakened(character) || isTechnomancer(character)) && (
        <p className="mt-2 text-sm text-amber">
          {L(
            `Cada fração de Essência perdida reduz ${isTechnomancer(character) ? 'a Ressonância' : 'a Magia'} em 1. Perda atual: ${after.essencePenalty}.`,
            `Each fraction of Essence lost reduces ${isTechnomancer(character) ? 'Resonance' : 'Magic'} by 1. Current loss: ${after.essencePenalty}.`,
          )}
        </p>
      )}
    </Panel>
  );
}
