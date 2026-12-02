import { L, locale } from '../i18n/lang';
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

const text = (pt: string, en: string) => () => L(pt, en);

/** Lista fixa do que cada etapa pede, mostrada desde o início da etapa. */
const DEFINITIONS: Record<StepId, RequirementDefinition[]> = {
  concept: [{ rule: 'concept', label: text('Definir o conceito do personagem', 'Define the character concept') }],
  priorities: [
    { rule: 'priority-all', label: text('Escolher um nível de A a E para cada coluna, sem repetir', 'Choose a level from A to E for each column, without repeats') },
    { rule: 'metatype', label: text('Escolher um meta-tipo disponível na prioridade de Meta-tipo', 'Choose a metatype available at the Metatype priority') },
    { rule: 'attribute-points', label: (c, d) => (c.priorities.attributes ? L(`Gastar exatamente os ${d.points.attributes.pool} pontos de atributo`, `Spend exactly the ${d.points.attributes.pool} attribute points`) : L('Gastar exatamente os pontos de atributo da prioridade', 'Spend exactly the attribute points from the priority')) },
    { rule: 'special-points', label: (c, d) => (c.priorities.metatype && c.metatype ? L(`Usar os ${d.points.special.pool} pontos de Atributo Especial (sobras são perdidas)`, `Use the ${d.points.special.pool} Special Attribute points (leftovers are lost)`) : L('Usar os pontos de Atributo Especial do meta-tipo (sobras são perdidas)', 'Use the metatype Special Attribute points (leftovers are lost)')) },
    { rule: 'attribute-max', label: text('Ter no máximo um atributo no limite natural e nenhum acima dele', 'Have at most one attribute at its natural maximum and none above it') },
  ],
  magic: [
    { rule: 'magic-path', label: text('Escolher um caminho permitido pela prioridade de Magia ou Ressonância', 'Choose a path allowed by the Magic or Resonance priority'), applies: (c) => c.awakening.type !== 'none' },
    { rule: 'free-skills', label: (_, d) => L(`Escolher ${d.option?.skills?.count} perícia(s) gratuita(s) em nível ${d.option?.skills?.rating}`, `Choose ${d.option?.skills?.count} free skill(s) at rating ${d.option?.skills?.rating}`), applies: (_, d) => Boolean(d.option?.skills) },
    { rule: 'aspected-group', label: text('Escolher o grupo de perícias do mago de aspecto', 'Choose the aspected magician skill group'), applies: (c) => c.awakening.type === 'aspected' },
    { rule: 'tradition', label: text('Escolher uma tradição mágica', 'Choose a magical tradition'), applies: (c) => isCaster(c) },
    { rule: 'spells', label: (_, d) => L(`Escolher até ${d.magicNatural * 2} feitiços (${d.freeSpells} gratuitos)`, `Choose up to ${d.magicNatural * 2} spells (${d.freeSpells} free)`), applies: (c) => isCaster(c) },
    { rule: 'complex-forms', label: (_, d) => L(`Escolher até ${d.natural.logic} formas complexas (${d.freeComplexForms} gratuitas)`, `Choose up to ${d.natural.logic} complex forms (${d.freeComplexForms} free)`), applies: (c) => isTechnomancer(c) },
    { rule: 'power-points', label: text('Não gastar mais Pontos de Poder do que o disponível', 'Do not spend more Power Points than available'), applies: (c) => isAdept(c) },
    { rule: 'magic-limits', label: text('Usar Magia, Ressonância, feitiços e poderes só se o caminho permitir', 'Use Magic, Resonance, spells and powers only if the path allows') },
  ],
  qualities: [
    { rule: 'quality-limits', label: (_, d) => L(`Até ${d.level.qualityLimit} de Carma em qualidades positivas e ${d.level.qualityLimit} em negativas`, `Up to ${d.level.qualityLimit} Karma in positive qualities and ${d.level.qualityLimit} in negative ones`) },
    { rule: 'quality-rules', label: text('Usar só qualidades permitidas e compatíveis entre si', 'Use only allowed and mutually compatible qualities') },
    { rule: 'quality-details', label: text('Preencher as escolhas e os detalhes de cada qualidade', 'Fill in the choices and details of each quality') },
    { rule: 'quality-gm', label: text('Confirmar com o mestre as qualidades que pedem aprovação', 'Check with the gamemaster the qualities that need approval'), applies: (c) => c.qualities.some((q) => q.id === 'atributo-excepcional' || q.id === 'sortudo') },
  ],
  skills: [
    { rule: 'skill-points', label: (c, d) => (c.priorities.skills ? L(`Gastar exatamente os ${d.points.skills.pool} pontos de perícia`, `Spend exactly the ${d.points.skills.pool} skill points`) : L('Gastar exatamente os pontos de perícia da prioridade', 'Spend exactly the skill points from the priority')) },
    { rule: 'group-points', label: (_, d) => L(`Gastar exatamente os ${d.points.groups.pool} pontos de grupo`, `Spend exactly the ${d.points.groups.pool} skill group points`), applies: (_, d) => d.points.groups.pool > 0 || d.points.groups.spent > 0 },
    { rule: 'skill-max', label: text('Manter perícias e grupos até o nível 6 (7 com Aptidão)', 'Keep skills and groups at rating 6 or less (7 with Aptitude)') },
    { rule: 'skill-access', label: text('Usar perícias de Magia e Ressonância só se o caminho permitir', 'Use Magic and Resonance skills only if the path allows') },
    { rule: 'skill-duplicate', label: text('Não comprar à parte uma perícia que já está em um grupo seu', 'Do not buy separately a skill that is already in one of your groups') },
    { rule: 'knowledge', label: text('Dar nome e nível de 1 a 6 a Conhecimentos e idiomas', 'Give Knowledge and language skills a name and a rating from 1 to 6') },
    { rule: 'native-language', label: text('Escolher o idioma nativo', 'Choose the native language') },
  ],
  resources: [
    { rule: 'nuyen', label: text('Não gastar mais neoienes do que o disponível', 'Do not spend more nuyen than available') },
    { rule: 'nuyen-carry', label: () => L(`Gastar quase tudo: só ${MAX_CARRIED_NUYEN.toLocaleString(locale())}¥ passam para o jogo`, `Spend nearly everything: only ${MAX_CARRIED_NUYEN.toLocaleString(locale())}¥ carry over into play`) },
    { rule: 'karma-to-nuyen', label: (_, d) => L(`Converter no máximo ${d.level.maxKarmaToNuyen} de Carma em neoienes`, `Convert at most ${d.level.maxKarmaToNuyen} Karma into nuyen`) },
    { rule: 'gear-limits', label: (_, d) => L(`Itens com Disponibilidade até ${d.level.maxAvailability} e Nível até ${d.level.maxDeviceRating}`, `Items with Availability up to ${d.level.maxAvailability} and Rating up to ${d.level.maxDeviceRating}`) },
    { rule: 'capacity', label: text('Respeitar Capacidade e suportes das modificações', 'Respect mod Capacity and mounts'), applies: (c) => c.gear.some((item) => item.parentId) },
    { rule: 'augmentation', label: text('Manter Essência acima de 0 e ampliações até +4 por atributo', 'Keep Essence above 0 and augmentations at +4 or less per attribute'), applies: (c) => c.gear.some((item) => item.augType || item.essence > 0) },
    { rule: 'augmentation-compat', label: text('Usar só ampliações compatíveis entre si', 'Use only mutually compatible augmentations'), applies: (c) => c.gear.some((item) => item.augType) },
  ],
  karma: [
    { rule: 'karma-balance', label: text('Não gastar mais Carma do que o disponível', 'Do not spend more Karma than available') },
    { rule: 'karma-carry', label: () => L(`Terminar com no máximo ${MAX_CARRIED_KARMA} de Carma sobrando`, `Finish with at most ${MAX_CARRIED_KARMA} Karma left over`) },
    { rule: 'contacts', label: text('Dar nome aos contatos e gastar até 7 de Carma em cada um', 'Name your contacts and spend up to 7 Karma on each') },
    { rule: 'allies', label: text('Manter espíritos, sprites e focos dentro dos limites', 'Keep spirits, sprites and foci within limits'), applies: (c) => isAwakened(c) || isTechnomancer(c) || c.spirits.length + c.sprites.length + c.foci.length > 0 },
  ],
  final: [],
  touches: [
    { rule: 'alias', label: text('Dar um nome ou pseudônimo ao personagem', 'Give the character a name or alias') },
    { rule: 'background', label: text('Escrever o histórico do personagem', 'Write the character background') },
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
      label: L('Resolver os erros das etapas 1 a 7', 'Fix the errors in steps 1 to 7'),
      status: failing.length ? 'error' : 'ok',
      messages: failing.length ? [L(`Há erros em ${failing.length} etapa(s); veja a revisão abaixo.`, `There are errors in ${failing.length} step(s); see the review below.`)] : [],
    });
  }
  return list;
}
