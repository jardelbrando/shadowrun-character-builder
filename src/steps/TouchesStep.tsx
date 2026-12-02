import { useCharacter } from '../store';
import { Field, NumberField, Panel, TextField } from '../ui/primitives';
import { L } from '../i18n/lang';

type TextKey = 'alias' | 'realName' | 'ethnicity' | 'age' | 'sex' | 'height' | 'weight';

const fields = (): { key: TextKey; label: string }[] => [
  { key: 'alias', label: L('Nome/Pseudônimo primário', 'Primary name/alias') },
  { key: 'realName', label: L('Nome verdadeiro', 'Real name') },
  { key: 'ethnicity', label: L('Etnia', 'Ethnicity') },
  { key: 'age', label: L('Idade', 'Age') },
  { key: 'sex', label: L('Sexo', 'Sex') },
  { key: 'height', label: L('Altura', 'Height') },
  { key: 'weight', label: L('Peso', 'Weight') },
];

export function TouchesStep({ onSheet }: { onSheet: () => void }) {
  const { character, edit } = useCharacter();
  const { personal } = character;
  return (
    <div className="space-y-4">
      <Panel title={L('Informações pessoais', 'Personal information')}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {fields().map(({ key, label }) => (
            <TextField key={key} label={label} value={personal[key]} onChange={(value) => edit((c) => void (c.personal[key] = value))} />
          ))}
        </div>
      </Panel>
      <Panel title={L('Reputação', 'Reputation')} term="concept:reputation">
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField label={L('Crédito das Ruas', 'Street Cred')} term="concept:streetCred" value={personal.streetCred} onChange={(value) => edit((c) => void (c.personal.streetCred = value))} />
          <NumberField label={L('Notoriedade', 'Notoriety')} term="concept:notoriety" value={personal.notoriety} onChange={(value) => edit((c) => void (c.personal.notoriety = value))} />
          <NumberField label={L('Consciência Pública', 'Public Awareness')} term="concept:publicAwareness" value={personal.publicAwareness} onChange={(value) => edit((c) => void (c.personal.publicAwareness = value))} />
        </div>
      </Panel>
      <Panel title={L('História', 'Story')}>
        <div className="grid gap-3">
          <Field label={L('Histórico', 'Background')}>
            <textarea className="input min-h-40" value={personal.background} onChange={(event) => edit((c) => void (c.personal.background = event.target.value))} />
          </Field>
          <Field label={L('Notas', 'Notes')}>
            <textarea className="input min-h-20" value={personal.notes} onChange={(event) => edit((c) => void (c.personal.notes = event.target.value))} />
          </Field>
        </div>
      </Panel>
      <div className="flex justify-end">
        <button type="button" className="btn btn-primary" onClick={onSheet}>{L('Gerar ficha', 'Generate sheet')}</button>
      </div>
    </div>
  );
}
