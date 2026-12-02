import {
  ATTRIBUTE_NAMES,
  CORE_ATTRIBUTES,
  PRIORITY_COLUMNS,
  byId,
  magicData,
  priorities,
  qualities,
  skillGroups,
  skills,
} from '../data';
import { gearName, mountName } from '../i18n/catalog';
import { L } from '../i18n/lang';
import type { Character } from '../schema/character';
import { capacityUsed, childrenOf } from './catalog';
import {
  CREATION_SKILL_MAX,
  MAX_AUGMENTATION_BONUS,
  MAX_CARRIED_KARMA,
  MAX_CARRIED_NUYEN,
  attributeMax,
  edgeMax,
  gearTotals,
  hasQuality,
  isAdept,
  isAwakened,
  isCaster,
  isTechnomancer,
  qualityValue,
  skillGroupRating,
  skillMax,
  skillRating,
  specialMax,
  type Derived,
} from './derive';

export const STEP_IDS = ['concept', 'priorities', 'magic', 'qualities', 'skills', 'resources', 'karma', 'final', 'touches'] as const;
export type StepId = (typeof STEP_IDS)[number];

export interface Issue {
  step: StepId;
  /** Requisito da etapa ao qual a pendência pertence (veja requirements.ts). */
  rule: string;
  severity: 'error' | 'warning';
  message: string;
}

export function validate(c: Character, d: Derived): Issue[] {
  const issues: Issue[] = [];
  const error = (step: StepId, rule: string, message: string) => issues.push({ step, rule, severity: 'error', message });
  const warn = (step: StepId, rule: string, message: string) => issues.push({ step, rule, severity: 'warning', message });

  // Etapa 1
  if (!c.personal.concept.trim()) warn('concept', 'concept', L('Defina o conceito do personagem.', 'Define the character concept.'));

  // Etapa 2: prioridades, meta-tipo e atributos
  const chosen = PRIORITY_COLUMNS.map((column) => c.priorities[column]).filter(Boolean);
  if (chosen.length < PRIORITY_COLUMNS.length) error('priorities', 'priority-all', L('Escolha uma prioridade para cada coluna.', 'Choose a priority for each column.'));
  if (new Set(chosen).size !== chosen.length) error('priorities', 'priority-all', L('Cada nível de prioridade só pode ser usado uma vez.', 'Each priority level can only be used once.'));

  if (!c.metatype) {
    error('priorities', 'metatype', L('Escolha um meta-tipo.', 'Choose a metatype.'));
  } else if (c.priorities.metatype && priorities[c.priorities.metatype].metatypes[c.metatype] === undefined) {
    error('priorities', 'metatype', L(`${d.metatype?.name} não está disponível na prioridade ${c.priorities.metatype}.`, `${d.metatype?.name} is not available at priority ${c.priorities.metatype}.`));
  }

  const attributeLeft = d.points.attributes.pool - d.points.attributes.spent;
  if (attributeLeft > 0) error('priorities', 'attribute-points', L(`Faltam gastar ${attributeLeft} pontos de atributo.`, `${attributeLeft} attribute points left to spend.`));
  if (attributeLeft < 0) error('priorities', 'attribute-points', L(`${-attributeLeft} pontos de atributo gastos a mais.`, `${-attributeLeft} attribute points overspent.`));

  const specialLeft = d.points.special.pool - d.points.special.spent;
  if (specialLeft < 0) error('priorities', 'special-points', L(`${-specialLeft} pontos de Atributo Especial gastos a mais.`, `${-specialLeft} Special Attribute points overspent.`));
  if (specialLeft > 0) warn('priorities', 'special-points', L(`${specialLeft} pontos de Atributo Especial sem uso serão perdidos.`, `${specialLeft} unused Special Attribute points will be lost.`));

  const atNaturalMax = CORE_ATTRIBUTES.filter((key) => d.natural[key] >= attributeMax(c, key));
  if (atNaturalMax.length > 1) {
    error('priorities', 'attribute-max', L(`Só um atributo pode estar no limite máximo natural (${atNaturalMax.map((k) => ATTRIBUTE_NAMES[k]).join(', ')}).`, `Only one attribute may be at its natural maximum (${atNaturalMax.map((k) => ATTRIBUTE_NAMES[k]).join(', ')}).`));
  }
  for (const key of CORE_ATTRIBUTES) {
    if (d.natural[key] > attributeMax(c, key)) error('priorities', 'attribute-max', L(`${ATTRIBUTE_NAMES[key]} acima do limite máximo.`, `${ATTRIBUTE_NAMES[key]} is above its maximum.`));
    if (d.bonus[key] > MAX_AUGMENTATION_BONUS) error('resources', 'augmentation', L(`${ATTRIBUTE_NAMES[key]}: ampliações limitadas a +${MAX_AUGMENTATION_BONUS}.`, `${ATTRIBUTE_NAMES[key]}: augmentations are limited to +${MAX_AUGMENTATION_BONUS}.`));
  }
  if (d.edge > edgeMax(c)) error('priorities', 'attribute-max', L('Trunfo acima do limite máximo.', 'Edge is above its maximum.'));

  // Etapa 3: magia ou ressonância
  const type = c.awakening.type;
  if (type !== 'none') {
    if (!d.option) {
      error('magic', 'magic-path', L('A prioridade de Magia ou Ressonância não permite este tipo de personagem.', 'The Magic or Resonance priority does not allow this character type.'));
    } else {
      const skillGrant = d.option.skills;
      if (skillGrant && c.awakening.freeSkills.length !== skillGrant.count) {
        error('magic', 'free-skills', L(`Escolha ${skillGrant.count} perícia(s) gratuita(s) em nível ${skillGrant.rating}.`, `Choose ${skillGrant.count} free skill(s) at rating ${skillGrant.rating}.`));
      }
      if (d.option.skillGroup && !c.awakening.freeSkillGroup) error('magic', 'aspected-group', L('Escolha o grupo de perícias do mago de aspecto.', 'Choose the aspected magician skill group.'));
      for (const id of c.awakening.freeSkills) {
        const skill = byId(skills, id);
        if (skillGrant?.kind === 'magic' && skill?.restricted !== 'magic') error('magic', 'free-skills', L(`${skill?.name ?? id} não é uma perícia Mágica.`, `${skill?.name ?? id} is not a Magical skill.`));
        if (skillGrant?.kind === 'resonance' && skill?.restricted !== 'resonance') error('magic', 'free-skills', L(`${skill?.name ?? id} não é uma perícia de Ressonância.`, `${skill?.name ?? id} is not a Resonance skill.`));
      }
    }
    if (isCaster(c) && !c.awakening.tradition) error('magic', 'tradition', L('Escolha uma tradição mágica.', 'Choose a magical tradition.'));
  }
  if (!isAwakened(c) && c.special.magic.points + c.special.magic.karmaRanks > 0) error('magic', 'magic-limits', L('Só personagens Despertos podem ter Magia.', 'Only Awakened characters can have Magic.'));
  if (!isTechnomancer(c) && c.special.resonance.points + c.special.resonance.karmaRanks > 0) error('magic', 'magic-limits', L('Só tecnomantes podem ter Ressonância.', 'Only technomancers can have Resonance.'));
  if (d.magicNatural > specialMax(c, 'magic')) error('magic', 'magic-limits', L('Magia acima do limite máximo.', 'Magic is above its maximum.'));
  if (d.resonanceNatural > specialMax(c, 'resonance')) error('magic', 'magic-limits', L('Ressonância acima do limite máximo.', 'Resonance is above its maximum.'));

  if (isCaster(c)) {
    const cap = d.magicNatural * 2;
    if (c.spells.length > cap) error('magic', 'spells', L(`Máximo de ${cap} feitiços (Magia x 2).`, `Maximum of ${cap} spells (Magic x 2).`));
    for (const kind of ['ritual', 'preparation'] as const) {
      const count = c.formulae.filter((f) => f.kind === kind).length;
      if (count > cap) error('magic', 'spells', L(`Máximo de ${cap} ${kind === 'ritual' ? 'rituais' : 'preparativos'} (Magia x 2).`, `Maximum of ${cap} ${kind === 'ritual' ? 'rituals' : 'preparations'} (Magic x 2).`));
    }
    if (c.spells.length < d.freeSpells) warn('magic', 'spells', L(`Ainda há ${d.freeSpells - c.spells.length} feitiço(s) gratuito(s).`, `${d.freeSpells - c.spells.length} free spell(s) still available.`));
  } else if (c.spells.length || c.formulae.length) {
    error('magic', 'magic-limits', L('Este personagem não conjura feitiços.', 'This character does not cast spells.'));
  }
  if (isTechnomancer(c)) {
    if (c.complexForms.length > d.natural.logic) error('magic', 'complex-forms', L(`Máximo de ${d.natural.logic} formas complexas (Lógica).`, `Maximum of ${d.natural.logic} complex forms (Logic).`));
    if (c.complexForms.length < d.freeComplexForms) warn('magic', 'complex-forms', L(`Ainda há ${d.freeComplexForms - c.complexForms.length} forma(s) complexa(s) gratuita(s).`, `${d.freeComplexForms - c.complexForms.length} free complex form(s) still available.`));
  } else if (c.complexForms.length) {
    error('magic', 'magic-limits', L('Só tecnomantes têm formas complexas.', 'Only technomancers have complex forms.'));
  }
  if (isAdept(c)) {
    if (d.points.powerPoints.spent > d.points.powerPoints.pool) error('magic', 'power-points', L('Pontos de Poder gastos além do disponível.', 'More Power Points spent than available.'));
    if (type === 'mysticAdept' && c.awakening.powerPointsBought > d.magicNatural) error('magic', 'power-points', L('Pontos de Poder comprados não podem superar a Magia.', 'Purchased Power Points cannot exceed Magic.'));
  } else if (c.adeptPowers.length) {
    error('magic', 'magic-limits', L('Só adeptos têm poderes de adepto.', 'Only adepts have adept powers.'));
  }

  // Etapa 4: qualidades
  const limit = d.level.qualityLimit;
  if (d.karma.positive > limit) error('qualities', 'quality-limits', L(`Qualidades positivas limitadas a ${limit} de Carma.`, `Positive qualities are limited to ${limit} Karma.`));
  if (d.karma.negative > limit) error('qualities', 'quality-limits', L(`Qualidades negativas limitadas a ${limit} de Carma.`, `Negative qualities are limited to ${limit} Karma.`));
  for (const entry of c.qualities) {
    const quality = byId(qualities, entry.id);
    if (!quality) {
      error('qualities', 'quality-rules', L(`Qualidade desconhecida: ${entry.id}.`, `Unknown quality: ${entry.id}.`));
      continue;
    }
    const requires = quality.requires;
    if (requires?.metatypes && c.metatype && !requires.metatypes.includes(c.metatype)) error('qualities', 'quality-rules', L(`${quality.name} não está disponível para ${d.metatype?.name}.`, `${quality.name} is not available to ${d.metatype?.name}.`));
    if ((requires?.awakened || requires?.magic) && !isAwakened(c)) error('qualities', 'quality-rules', L(`${quality.name} exige atributo Magia.`, `${quality.name} requires the Magic attribute.`));
    if (requires?.casterOrTechnomancer && !isCaster(c) && !isTechnomancer(c)) error('qualities', 'quality-rules', L(`${quality.name} exige um conjurador ou tecnomante.`, `${quality.name} requires a spellcaster or technomancer.`));
    for (const other of quality.incompatible ?? []) {
      if (hasQuality(c, other)) error('qualities', 'quality-rules', L(`${quality.name} é incompatível com ${byId(qualities, other)?.name}.`, `${quality.name} is incompatible with ${byId(qualities, other)?.name}.`));
    }
    if (quality.gmApproval) warn('qualities', 'quality-gm', L(`${quality.name} depende da aprovação do mestre.`, `${quality.name} requires gamemaster approval.`));
    if (quality.choice === 'attribute' && !entry.attribute) error('qualities', 'quality-details', L(`Escolha o atributo de ${quality.name}.`, `Choose the attribute for ${quality.name}.`));
    if (entry.id === 'atributo-excepcional' && entry.attribute === 'edge') error('qualities', 'quality-rules', L('Atributo Excepcional não afeta Trunfo.', 'Exceptional Attribute does not affect Edge.'));
    if (quality.choice === 'limits' && entry.limits.physical + entry.limits.mental + entry.limits.social !== entry.rating) {
      error('qualities', 'quality-details', L(`Distribua ${entry.rating} nível(is) de ${quality.name} entre os limites.`, `Distribute ${entry.rating} rating(s) of ${quality.name} among the limits.`));
    }
    if (quality.choice === 'mentor' && !c.awakening.mentorSpirit) error('qualities', 'quality-details', L('Escolha o espírito mentor.', 'Choose the mentor spirit.'));
    if (quality.needsNote && !entry.note.trim()) warn('qualities', 'quality-details', L(`${quality.name}: informe ${quality.needsNote.toLowerCase()}.`, `${quality.name}: specify the ${quality.needsNote.toLowerCase()}.`));
    if (!qualityValue(entry)) warn('qualities', 'quality-details', L(`${quality.name} está sem custo definido.`, `${quality.name} has no cost set.`));
  }

  // Etapa 5: perícias
  const skillLeft = d.points.skills.pool - d.points.skills.spent;
  if (skillLeft > 0) error('skills', 'skill-points', L(`Faltam gastar ${skillLeft} pontos de perícia.`, `${skillLeft} skill points left to spend.`));
  if (skillLeft < 0) error('skills', 'skill-points', L(`${-skillLeft} pontos de perícia gastos a mais.`, `${-skillLeft} skill points overspent.`));
  const groupLeft = d.points.groups.pool - d.points.groups.spent;
  if (groupLeft > 0) error('skills', 'group-points', L(`Faltam gastar ${groupLeft} pontos de grupo de perícias.`, `${groupLeft} skill group points left to spend.`));
  if (groupLeft < 0) error('skills', 'group-points', L(`${-groupLeft} pontos de grupo gastos a mais.`, `${-groupLeft} skill group points overspent.`));

  const aspected = c.awakening.freeSkillGroup;
  const allowedMagicSkills = type === 'aspected' ? (byId(skillGroups, aspected)?.skills ?? []) : null;

  for (const skill of skills) {
    const rating = skillRating(c, skill.id);
    if (!rating) continue;
    if (rating > skillMax(c, skill.id)) error('skills', 'skill-max', L(`${skill.name} acima do nível máximo na criação.`, `${skill.name} is above the maximum rating at creation.`));
    if (skill.restricted === 'magic') {
      if (!isCaster(c)) error('skills', 'skill-access', L(`${skill.name} exige um conjurador.`, `${skill.name} requires a spellcaster.`));
      if (allowedMagicSkills && !allowedMagicSkills.includes(skill.id)) error('skills', 'skill-access', L(`${skill.name} está fora do grupo do mago de aspecto.`, `${skill.name} is outside the aspected magician's group.`));
    }
    if (skill.restricted === 'resonance' && !isTechnomancer(c)) error('skills', 'skill-access', L(`${skill.name} exige Ressonância.`, `${skill.name} requires Resonance.`));
    if (skill.restricted === 'astral') {
      const percepts = isCaster(c) || c.adeptPowers.some((p) => p.id === 'percepcao-astral');
      if (!percepts) error('skills', 'skill-access', L('Sentido Astral exige percepção astral.', 'Assensing requires astral perception.'));
    }
    const group = skillGroups.find((g) => g.skills.includes(skill.id) && skillGroupRating(c, g.id) > 0);
    if (group) error('skills', 'skill-duplicate', L(`${skill.name} já faz parte do grupo ${group.name}.`, `${skill.name} is already part of the ${group.name} group.`));
  }
  for (const group of skillGroups) {
    const rating = skillGroupRating(c, group.id);
    if (!rating) continue;
    if (rating > CREATION_SKILL_MAX) error('skills', 'skill-max', L(`Grupo ${group.name} acima do nível máximo.`, `${group.name} group is above the maximum rating.`));
    if (group.restricted === 'magic' && (!isCaster(c) || type === 'adept')) error('skills', 'skill-access', L(`Grupo ${group.name} exige um conjurador.`, `${group.name} group requires a spellcaster.`));
    if (type === 'aspected' && group.restricted === 'magic' && group.id !== aspected) error('skills', 'skill-access', L(`Grupo ${group.name} está fora do escolhido pelo mago de aspecto.`, `${group.name} group is not the one chosen by the aspected magician.`));
    if (group.restricted === 'resonance' && !isTechnomancer(c)) error('skills', 'skill-access', L(`Grupo ${group.name} exige Ressonância.`, `${group.name} group requires Resonance.`));
  }
  for (const entry of [...c.knowledge, ...c.languages.filter((l) => !l.native)]) {
    if (!entry.name.trim()) warn('skills', 'knowledge', L('Há uma perícia de Conhecimento ou Idioma sem nome.', 'A Knowledge or Language skill has no name.'));
    if (entry.points + entry.karmaRanks > CREATION_SKILL_MAX) error('skills', 'knowledge', L(`${entry.name || 'Perícia'} acima do nível 6.`, `${entry.name || 'Skill'} is above rating 6.`));
    if (entry.points + entry.karmaRanks < 1) error('skills', 'knowledge', L(`${entry.name || 'Perícia'} precisa de ao menos nível 1.`, `${entry.name || 'Skill'} needs at least rating 1.`));
  }
  const natives = c.languages.filter((l) => l.native).length;
  const nativeLimit = hasQuality(c, 'bilingue') ? 2 : 1;
  if (natives < 1) error('skills', 'native-language', L('Escolha o idioma nativo.', 'Choose the native language.'));
  if (natives > nativeLimit) error('skills', 'native-language', L(`Máximo de ${nativeLimit} idioma(s) nativo(s).`, `Maximum of ${nativeLimit} native language(s).`));

  // Etapa 6: recursos
  if (d.nuyen.remaining < 0) error('resources', 'nuyen', L(`${-d.nuyen.remaining}¥ gastos além do disponível.`, `${-d.nuyen.remaining}¥ spent beyond what is available.`));
  if (d.nuyen.remaining > MAX_CARRIED_NUYEN) warn('resources', 'nuyen-carry', L(`Só ${MAX_CARRIED_NUYEN}¥ passam para o jogo. O excedente será perdido.`, `Only ${MAX_CARRIED_NUYEN}¥ carry over into play. The rest will be lost.`));
  if (c.karmaToNuyen > d.level.maxKarmaToNuyen) error('resources', 'karma-to-nuyen', L(`Máximo de ${d.level.maxKarmaToNuyen} Carma em neoienes.`, `Maximum of ${d.level.maxKarmaToNuyen} Karma converted to nuyen.`));
  if (d.essence <= 0) error('resources', 'augmentation', L('A Essência precisa ficar acima de 0.', 'Essence must stay above 0.'));
  for (const item of c.gear) {
    const totals = gearTotals(item);
    if (totals.availability > d.level.maxAvailability) error('resources', 'gear-limits', L(`${gearName(item) || 'Item'}: Disponibilidade acima de ${d.level.maxAvailability}.`, `${gearName(item) || 'Item'}: Availability above ${d.level.maxAvailability}.`));
    if (item.deviceRating > d.level.maxDeviceRating) error('resources', 'gear-limits', L(`${gearName(item) || 'Item'}: Nível de Dispositivo acima de ${d.level.maxDeviceRating}.`, `${gearName(item) || 'Item'}: Device Rating above ${d.level.maxDeviceRating}.`));
    if (!item.name.trim()) warn('resources', 'gear-limits', L('Há um item sem nome.', 'An item has no name.'));
  }
  for (const parent of c.gear.filter((item) => item.capacityGiven > 0 || c.gear.some((other) => other.parentId === item.id))) {
    const used = capacityUsed(c, parent.id);
    if (used > parent.capacityGiven) error('resources', 'capacity', L(`${gearName(parent)}: ${used} de Capacidade usada, com ${parent.capacityGiven} disponível.`, `${gearName(parent)}: ${used} Capacity used, ${parent.capacityGiven} available.`));
    const mounts = childrenOf(c, parent.id).map((item) => item.mount).filter((mount) => ['Sobre o cano', 'Sob o cano', 'Cano'].includes(mount));
    const repeated = mounts.find((mount, index) => mounts.indexOf(mount) !== index);
    if (repeated) error('resources', 'capacity', L(`${gearName(parent)}: há dois acessórios no suporte "${repeated}".`, `${gearName(parent)}: two accessories share the "${mountName(repeated)}" mount.`));
  }
  for (const group of new Set(c.gear.map((item) => item.exclusive).filter(Boolean))) {
    const items = c.gear.filter((item) => item.exclusive === group);
    if (items.length < 2) continue;
    const message = L(`${items.map(gearName).join(' e ')} não podem ser combinados.`, `${items.map(gearName).join(' and ')} cannot be combined.`);
    // O livro abre exceção para versões sem fio de melhorias de Reação.
    if (group === 'reaction') warn('resources', 'augmentation-compat', message);
    else error('resources', 'augmentation-compat', message);
  }
  if (c.adeptPowers.some((power) => power.id === 'reflexos-melhorados') && c.gear.some((item) => item.exclusive === 'reaction')) {
    warn('resources', 'augmentation-compat', L('Reflexos Melhorados não combinam com outros aumentos de Iniciativa.', 'Improved Reflexes do not stack with other Initiative boosts.'));
  }
  if (hasQuality(c, 'sistema-sensivel') && c.gear.some((item) => item.augType === 'bio')) error('resources', 'augmentation-compat', L('Sistema Sensível rejeita biônicos.', 'Sensitive System rejects bioware.'));
  if (type !== 'none' && d.essencePenalty > 0) warn('resources', 'augmentation', L(`A perda de Essência reduziu Magia/Ressonância em ${d.essencePenalty}.`, `Essence loss reduced Magic/Resonance by ${d.essencePenalty}.`));

  // Etapa 7: Carma
  if (d.karma.remaining < 0) error('karma', 'karma-balance', L(`${-d.karma.remaining} de Carma gastos além do disponível.`, `${-d.karma.remaining} Karma spent beyond what is available.`));
  if (d.karma.remaining > MAX_CARRIED_KARMA) error('karma', 'karma-carry', L(`Só ${MAX_CARRIED_KARMA} de Carma passam para o jogo. Gaste ${d.karma.remaining - MAX_CARRIED_KARMA}.`, `Only ${MAX_CARRIED_KARMA} Karma carries over into play. Spend ${d.karma.remaining - MAX_CARRIED_KARMA} more.`));
  for (const contact of c.contacts) {
    if (contact.connection + contact.loyalty > 7) error('karma', 'contacts', L(`${contact.name || 'Contato'}: máximo de 7 Carma por contato.`, `${contact.name || 'Contact'}: maximum of 7 Karma per contact.`));
    if (!contact.name.trim()) warn('karma', 'contacts', L('Há um contato sem nome.', 'A contact has no name.'));
  }
  if (c.spirits.length && !isCaster(c)) error('karma', 'allies', L('Só conjuradores vinculam espíritos.', 'Only spellcasters can bind spirits.'));
  if (c.spirits.length > d.natural.charisma) error('karma', 'allies', L(`Máximo de ${d.natural.charisma} espíritos vinculados (Carisma).`, `Maximum of ${d.natural.charisma} bound spirits (Charisma).`));
  if (c.sprites.length && !isTechnomancer(c)) error('karma', 'allies', L('Só tecnomantes registram sprites.', 'Only technomancers can register sprites.'));
  if (c.sprites.length > d.natural.charisma) error('karma', 'allies', L(`Máximo de ${d.natural.charisma} sprites registrados (Carisma).`, `Maximum of ${d.natural.charisma} registered sprites (Charisma).`));
  if (c.foci.length && !isAwakened(c)) error('karma', 'allies', L('Só Despertos vinculam focos.', 'Only the Awakened can bond foci.'));
  const focusForce = c.foci.reduce((sum, f) => sum + f.force, 0);
  if (focusForce > d.magicNatural * 2 && isAwakened(c)) error('karma', 'allies', L(`Poder total de focos limitado a ${d.magicNatural * 2} (Magia x 2).`, `Total focus Force is limited to ${d.magicNatural * 2} (Magic x 2).`));
  const knownFocus = (id: string) => magicData.focusTypes.some((f) => f.id === id);
  if (c.foci.some((f) => !knownFocus(f.type))) error('karma', 'allies', L('Há um foco de tipo desconhecido.', 'A focus has an unknown type.'));

  // Etapa 9
  if (!c.personal.alias.trim()) warn('touches', 'alias', L('Dê um nome ou pseudônimo ao personagem.', 'Give the character a name or alias.'));
  if (!c.personal.background.trim()) warn('touches', 'background', L('Escreva o histórico do personagem.', 'Write the character background.'));

  return issues;
}
