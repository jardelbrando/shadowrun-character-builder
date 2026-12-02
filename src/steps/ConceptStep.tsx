import { gameLevels } from '../data';
import { useCharacter } from '../store';
import { Choice, Panel, TextField } from '../ui/primitives';
import { L } from '../i18n/lang';

const roles = () => L('Face|Conjurador|Tecnauta|Tecnomante|Fusor|Samurai Urbano', 'Face|Spellcaster|Decker|Technomancer|Rigger|Street Samurai').split('|');

export function ConceptStep() {
  const { character, edit } = useCharacter();
  return (
    <div className="space-y-4">
      <Panel title={L('Conceito', 'Concept')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label={L('Nome de rua', 'Street name')} value={character.personal.alias} onChange={(value) => edit((c) => void (c.personal.alias = value))} />
          <TextField label={L('Jogador', 'Player')} value={character.personal.player} onChange={(value) => edit((c) => void (c.personal.player = value))} />
          <TextField className="sm:col-span-2" label={L('Conceito', 'Concept')} placeholder={L('Quem é este runner?', 'Who is this runner?')} value={character.personal.concept} onChange={(value) => edit((c) => void (c.personal.concept = value))} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {roles().map((role) => (
            <button key={role} type="button" className="btn" onClick={() => edit((c) => void (c.personal.concept = role))}>
              {role}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title={L('Nível de jogo', 'Game level')} term="concept:gameLevel">
        <div className="grid gap-3 md:grid-cols-3">
          {gameLevels.map((level) => (
            <Choice key={level.id} selected={character.gameLevel === level.id} onClick={() => edit((c) => void (c.gameLevel = level.id as typeof c.gameLevel))}>
              <div className="font-display text-sm font-bold">{level.name}</div>
              <dl className="mt-2 grid grid-cols-2 gap-x-2 font-mono text-xs text-mute">
                <dt>{L('Carma', 'Karma')}</dt>
                <dd className="text-right text-ink">{level.karma}</dd>
                <dt>{L('Disponibilidade', 'Availability')}</dt>
                <dd className="text-right text-ink">{level.maxAvailability}</dd>
                <dt>{L('Nível de dispositivo', 'Device rating')}</dt>
                <dd className="text-right text-ink">{level.maxDeviceRating}</dd>
                <dt>{L('Carma em ¥', 'Karma to ¥')}</dt>
                <dd className="text-right text-ink">{level.maxKarmaToNuyen}</dd>
              </dl>
            </Choice>
          ))}
        </div>
      </Panel>
    </div>
  );
}
