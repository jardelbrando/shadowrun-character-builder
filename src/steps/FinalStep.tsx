import { STEP_IDS, type StepId } from '../engine/validate';
import { Term } from '../ui/Term';
import { isTechnomancer } from '../engine/derive';
import { useCharacter } from '../store';
import { IssueList, Panel } from '../ui/primitives';
import { initiativeText } from '../sheet/format';
import { L } from '../i18n/lang';

export const STEP_TITLES = (): Record<StepId, string> => ({
  concept: L('Conceito', 'Concept'),
  priorities: L('Prioridades', 'Priorities'),
  magic: L('Magia ou Ressonância', 'Magic or Resonance'),
  qualities: L('Qualidades', 'Qualities'),
  skills: L('Perícias', 'Skills'),
  resources: L('Recursos', 'Resources'),
  karma: L('Carma', 'Karma'),
  final: L('Cálculos finais', 'Final calculations'),
  touches: L('Toques finais', 'Finishing touches'),
});

function Stat({ label, term, value }: { label: string; term?: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-line/60 py-0.5">
      <span className="text-mute">{term ? <Term id={term}>{label}</Term> : label}</span>
      <span className="font-mono text-accent">{value}</span>
    </div>
  );
}

export function FinalStep() {
  const { character, derived: d, issues } = useCharacter();
  const limit = (key: keyof typeof d.limits) => (d.limitBonus[key] ? `${d.limits[key]} (${d.limits[key] + d.limitBonus[key]})` : d.limits[key]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Panel title={L('Iniciativas', 'Initiatives')} term="stat:initiative">
          <Stat label={L('Física', 'Physical')} term="stat:initiative" value={initiativeText(d.initiative.natural, d.initiative.value, d.initiative.dice)} />
          <Stat label="Astral" term="stat:astral" value={`${d.astralInitiative.value} + ${d.astralInitiative.dice}D6`} />
          <Stat label={L('Matriz RA', 'Matrix AR')} term="stat:matrix" value={`${d.matrixAR.value} + ${d.matrixAR.dice}D6`} />
          {isTechnomancer(character) && <Stat label={L('RV, sim fechado', 'VR, cold sim')} term="stat:matrix" value={`${d.matrixCold.value} + ${d.matrixCold.dice}D6`} />}
          {isTechnomancer(character) && <Stat label={L('RV, sim aberto', 'VR, hot sim')} term="stat:matrix" value={`${d.matrixHot.value} + ${d.matrixHot.dice}D6`} />}
        </Panel>
        <Panel title={L('Limites inerentes', 'Inherent limits')} term="stat:limits">
          <Stat label={L('Físico', 'Physical')} term="stat:limit-physical" value={limit('physical')} />
          <Stat label="Mental" term="stat:limit-mental" value={limit('mental')} />
          <Stat label="Social" term="stat:limit-social" value={limit('social')} />
        </Panel>
        <Panel title={L('Monitor de condição', 'Condition monitor')} term="stat:monitor">
          <Stat label={L('Físico', 'Physical')} term="stat:monitor-physical" value={d.monitors.physical} />
          <Stat label={L('Atordoamento', 'Stun')} term="stat:monitor-stun" value={d.monitors.stun} />
          <Stat label={L('Excesso', 'Overflow')} term="stat:overflow" value={d.monitors.overflow} />
        </Panel>
        <Panel title={L('Testes de atributo', 'Attribute-only tests')}>
          <Stat label={L('Compostura', 'Composure')} term="stat:composure" value={d.composure} />
          <Stat label={L('Julgar Intenções', 'Judge Intentions')} term="stat:judge" value={d.judgeIntentions} />
          <Stat label={L('Memória', 'Memory')} term="stat:memory" value={d.memory} />
          <Stat label={L('Erguer/Carregar', 'Lift/Carry')} term="stat:lift" value={d.liftCarry} />
        </Panel>
        <Panel title={L('Movimento', 'Movement')} term="stat:movement">
          <Stat label={L('Andar', 'Walk')} value={`${d.movement.walk} m`} />
          <Stat label={L('Correr', 'Run')} value={`${d.movement.run} m`} />
          <Stat label={L('Disparada', 'Sprint')} value={`+${d.movement.sprintPerHit} m/${L('sucesso', 'hit')}`} />
        </Panel>
        {isTechnomancer(character) && (
          <Panel title={L('Persona viva', 'Living persona')} term="persona:living">
            <Stat label={L('Ataque', 'Attack')} term="persona:attack" value={d.persona.attack} />
            <Stat label={L('Corrupção', 'Sleaze')} term="persona:sleaze" value={d.persona.sleaze} />
            <Stat label={L('Processamento de Dados', 'Data Processing')} term="persona:data" value={d.persona.dataProcessing} />
            <Stat label="Firewall" term="persona:firewall" value={d.persona.firewall} />
            <Stat label={L('Nível de Dispositivo', 'Device Rating')} term="persona:device" value={d.persona.deviceRating} />
          </Panel>
        )}
      </div>
      <Panel title={L('Revisão', 'Review')}>
        <div className="grid gap-4 md:grid-cols-2">
          {STEP_IDS.map((step) => {
            const list = issues.filter((issue) => issue.step === step);
            return (
              <div key={step}>
                <h4 className="label mb-1">{STEP_TITLES()[step]}</h4>
                <IssueList issues={list} />
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
