import type { Character } from '../schema/character';
import { isAdept, isAwakened, isCaster, isTechnomancer, MAX_CARRIED_KARMA, MAX_CARRIED_NUYEN, type Derived } from './derive';
import { STEP_IDS, type Issue, type StepId } from './validate';

interface RequirementDefinition {
  rule: string;
  label: (c: Character, d: Derived) => string;
  /** Requisitos que dependem de outra escolha só aparecem quando valem. */
  applies?: (c: Character, d: Derived) => boolean;
}

export interface Requirement {
  rule: string;
  label: string;
  status: 'ok' | 'warning' | 'error';
  messages: string[];
}

const text = (value: string) => () => value;

/** Lista fixa do que cada etapa pede, mostrada desde o início da etapa. */
const DEFINITIONS: Record<StepId, RequirementDefinition[]> = {
  concept: [{ rule: 'concept', label: text('Definir o conceito do personagem') }],
  priorities: [
    { rule: 'priority-all', label: text('Escolher um nível de A a E para cada coluna, sem repetir') },
    { rule: 'metatype', label: text('Escolher um meta-tipo disponível na prioridade de Meta-tipo') },
    { rule: 'attribute-points', label: (c, d) => (c.priorities.attributes ? `Gastar exatamente os ${d.points.attributes.pool} pontos de atributo` : 'Gastar exatamente os pontos de atributo da prioridade') },
    { rule: 'special-points', label: (c, d) => (c.priorities.metatype && c.metatype ? `Usar os ${d.points.special.pool} pontos de Atributo Especial (sobras são perdidas)` : 'Usar os pontos de Atributo Especial do meta-tipo (sobras são perdidas)') },
    { rule: 'attribute-max', label: text('Ter no máximo um atributo no limite natural e nenhum acima dele') },
  ],
  magic: [
    { rule: 'magic-path', label: text('Escolher um caminho permitido pela prioridade de Magia ou Ressonância'), applies: (c) => c.awakening.type !== 'none' },
    { rule: 'free-skills', label: (_, d) => `Escolher ${d.option?.skills?.count} perícia(s) gratuita(s) em nível ${d.option?.skills?.rating}`, applies: (_, d) => Boolean(d.option?.skills) },
    { rule: 'aspected-group', label: text('Escolher o grupo de perícias do mago de aspecto'), applies: (c) => c.awakening.type === 'aspected' },
    { rule: 'tradition', label: text('Escolher uma tradição mágica'), applies: (c) => isCaster(c) },
    { rule: 'spells', label: (_, d) => `Escolher até ${d.magicNatural * 2} feitiços (${d.freeSpells} gratuitos)`, applies: (c) => isCaster(c) },
    { rule: 'complex-forms', label: (_, d) => `Escolher até ${d.natural.logic} formas complexas (${d.freeComplexForms} gratuitas)`, applies: (c) => isTechnomancer(c) },
    { rule: 'power-points', label: text('Não gastar mais Pontos de Poder do que o disponível'), applies: (c) => isAdept(c) },
    { rule: 'magic-limits', label: text('Usar Magia, Ressonância, feitiços e poderes só se o caminho permitir') },
  ],
  qualities: [
    { rule: 'quality-limits', label: (_, d) => `Até ${d.level.qualityLimit} de Carma em qualidades positivas e ${d.level.qualityLimit} em negativas` },
    { rule: 'quality-rules', label: text('Usar só qualidades permitidas e compatíveis entre si') },
    { rule: 'quality-details', label: text('Preencher as escolhas e os detalhes de cada qualidade') },
    { rule: 'quality-gm', label: text('Confirmar com o mestre as qualidades que pedem aprovação'), applies: (c) => c.qualities.some((q) => q.id === 'atributo-excepcional' || q.id === 'sortudo') },
  ],
  skills: [
    { rule: 'skill-points', label: (c, d) => (c.priorities.skills ? `Gastar exatamente os ${d.points.skills.pool} pontos de perícia` : 'Gastar exatamente os pontos de perícia da prioridade') },
    { rule: 'group-points', label: (_, d) => `Gastar exatamente os ${d.points.groups.pool} pontos de grupo`, applies: (_, d) => d.points.groups.pool > 0 || d.points.groups.spent > 0 },
    { rule: 'skill-max', label: text('Manter perícias e grupos até o nível 6 (7 com Aptidão)') },
    { rule: 'skill-access', label: text('Usar perícias de Magia e Ressonância só se o caminho permitir') },
    { rule: 'skill-duplicate', label: text('Não comprar à parte uma perícia que já está em um grupo seu') },
    { rule: 'knowledge', label: text('Dar nome e nível de 1 a 6 a Conhecimentos e idiomas') },
    { rule: 'native-language', label: text('Escolher o idioma nativo') },
  ],
  resources: [
    { rule: 'nuyen', label: text('Não gastar mais neoienes do que o disponível') },
    { rule: 'nuyen-carry', label: text(`Gastar quase tudo: só ${MAX_CARRIED_NUYEN.toLocaleString('pt-BR')}¥ passam para o jogo`) },
    { rule: 'karma-to-nuyen', label: (_, d) => `Converter no máximo ${d.level.maxKarmaToNuyen} de Carma em neoienes` },
    { rule: 'gear-limits', label: (_, d) => `Itens com Disponibilidade até ${d.level.maxAvailability} e Nível até ${d.level.maxDeviceRating}` },
    { rule: 'capacity', label: text('Respeitar Capacidade e suportes das modificações'), applies: (c) => c.gear.some((item) => item.parentId) },
    { rule: 'augmentation', label: text('Manter Essência acima de 0 e ampliações até +4 por atributo'), applies: (c) => c.gear.some((item) => item.augType || item.essence > 0) },
    { rule: 'augmentation-compat', label: text('Usar só ampliações compatíveis entre si'), applies: (c) => c.gear.some((item) => item.augType) },
  ],
  karma: [
    { rule: 'karma-balance', label: text('Não gastar mais Carma do que o disponível') },
    { rule: 'karma-carry', label: text(`Terminar com no máximo ${MAX_CARRIED_KARMA} de Carma sobrando`) },
    { rule: 'contacts', label: text('Dar nome aos contatos e gastar até 7 de Carma em cada um') },
    { rule: 'allies', label: text('Manter espíritos, sprites e focos dentro dos limites'), applies: (c) => isAwakened(c) || isTechnomancer(c) || c.spirits.length + c.sprites.length + c.foci.length > 0 },
  ],
  final: [],
  touches: [
    { rule: 'alias', label: text('Dar um nome ou pseudônimo ao personagem') },
    { rule: 'background', label: text('Escrever o histórico do personagem') },
  ],
};

export const requirementRules = (step: StepId) => DEFINITIONS[step].map((definition) => definition.rule);

export function stepRequirements(step: StepId, c: Character, d: Derived, issues: Issue[]): Requirement[] {
  const own = issues.filter((issue) => issue.step === step);
  const list: Requirement[] = DEFINITIONS[step]
    .filter((definition) => !definition.applies || definition.applies(c, d) || own.some((issue) => issue.rule === definition.rule))
    .map((definition) => {
      const matches = own.filter((issue) => issue.rule === definition.rule);
      return {
        rule: definition.rule,
        label: definition.label(c, d),
        status: matches.some((issue) => issue.severity === 'error') ? 'error' : matches.length ? 'warning' : 'ok',
        messages: matches.map((issue) => issue.message),
      };
    });
  // Os Cálculos finais pedem as outras etapas sem erros.
  if (step === 'final') {
    const others = STEP_IDS.filter((id) => id !== 'final' && id !== 'touches');
    const failing = others.filter((id) => issues.some((issue) => issue.step === id && issue.severity === 'error'));
    list.push({
      rule: 'all-steps',
      label: 'Resolver os erros das etapas 1 a 7',
      status: failing.length ? 'error' : 'ok',
      messages: failing.length ? [`Há erros em ${failing.length} etapa(s); veja a revisão abaixo.`] : [],
    });
  }
  return list;
}
