import { motion } from 'motion/react';
import { stepRequirements, type Requirement } from '../engine/requirements';
import type { StepId } from '../engine/validate';
import { useCharacter } from '../store';
import { L } from '../i18n/lang';

const ICON: Record<Requirement['status'], string> = { ok: '✓', warning: '▲', error: '✖' };
const TONE: Record<Requirement['status'], string> = { ok: 'text-acid', warning: 'text-amber', error: 'text-alert' };

/** Lista fixa do que a etapa pede, com o estado de cada requisito. */
export function StepRequirements({ step }: { step: StepId }) {
  const { character, derived, issues } = useCharacter();
  const list = stepRequirements(step, character, derived, issues);
  if (!list.length) return null;
  const done = list.filter((item) => item.status !== 'error').length;
  const complete = done === list.length;

  return (
    <section aria-label={L('Requisitos da etapa', 'Step requirements')} className={`cut-sm mb-4 border border-l-4 bg-panel/90 p-3 ${complete ? 'border-line border-l-acid' : 'border-line border-l-alert'}`}>
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-sm font-bold tracking-wide text-accent uppercase">
          <span aria-hidden="true" className="mr-2 font-tag text-lg">//</span>
          {L('Requisitos para avançar', 'Requirements to advance')}
        </h3>
        <span className={`font-mono text-sm ${complete ? 'text-acid' : 'text-alert'}`}>
          {done} {L('de', 'of')} {list.length} {L('cumpridos', 'met')}
        </span>
      </header>
      <ul className="space-y-1">
        {list.map((item) => (
          <li key={item.rule}>
            <div className="flex gap-2">
              <motion.span key={item.status} initial={{ scale: 1.6 }} animate={{ scale: 1 }} aria-hidden="true" className={`w-4 shrink-0 text-center font-mono ${TONE[item.status]}`}>
                {ICON[item.status]}
              </motion.span>
              <span className={item.status === 'ok' ? 'text-mute' : ''}>
                {item.label}
                <span className="sr-only">{item.status === 'ok' ? L(' (cumprido)', ' (met)') : item.status === 'warning' ? L(' (aviso)', ' (warning)') : L(' (pendente)', ' (pending)')}</span>
              </span>
            </div>
            {item.status !== 'ok' && (
              <ul className="ml-6 text-sm">
                {item.messages.map((message) => (
                  <li key={message} className={TONE[item.status]}>{message}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
