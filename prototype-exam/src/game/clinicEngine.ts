export type ZoneId = 'ears' | 'feet' | 'trunk' | 'flanks' | 'tail';
export type ToolId = 'hands' | 'thermal' | 'hoof_pick' | 'swab';
export type ConditionId = 'ear_overheat' | 'sole_dryness' | 'skin_irritation' | 'healthy';
export type GamePhase = 'title' | 'playing' | 'paused' | 'report';
export type FindingSeverity = 'normal' | 'notable' | 'unsuitable';
export type TreatType = 'apple' | 'browse';

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  subtitle: string;
  recommendedTools: ToolId[];
}

export interface ToolMeta {
  id: ToolId;
  name: string;
  shortName: string;
  subtitle: string;
  shortcut: string;
  invasiveness: 'gentle' | 'non_contact' | 'moderate' | 'invasive';
  calmnessLabel: string;
}

export interface ConditionProfile {
  id: ConditionId;
  title: string;
  shortSummary: string;
  clinicalExplanation: string;
  careRecommendation: string;
  keyZone: ZoneId | null;
  keyTools: ToolId[];
}

export interface InspectionLogEntry {
  id: string;
  stepNumber: number;
  zoneId: ZoneId;
  toolId: ToolId;
  measurement: string;
  note: string;
  severity: FindingSeverity;
  calmnessDelta: number;
  wasRushed: boolean;
  isKeyClue: boolean;
}

export interface ClinicSessionState {
  caseNumber: number;
  conditionId: ConditionId;
  conclusionOptions: ConditionId[];
  selectedTool: ToolId;
  selectedZone: ZoneId | null;
  calmness: number; // 0..100
  elephantSteppedAway: boolean;
  inspections: InspectionLogEntry[];
  inspectedZones: ZoneId[];
  handContactZones: ZoneId[];
  rewardsGiven: number;
  nextTreat: TreatType;
  lastActionTimestampMs: number | null;
  selectedConclusion: ConditionId | null;
  submittedReport: ReportEvaluation | null;
}

export interface ReportEvaluation {
  chosenConditionId: ConditionId;
  actualConditionId: ConditionId;
  isCorrect: boolean;
  protocolScore: number; // 0..100
  zonesInspectedCount: number;
  keyClueFound: boolean;
  finalCalmness: number;
  rewardsGiven: number;
  steppedAwayCount: number;
}

export const CALMNESS_STEP_AWAY_THRESHOLD = 30;
export const CALMNESS_RESUME_THRESHOLD = 35;
export const INITIAL_CALMNESS = 82;
export const REWARD_CALMNESS_GAIN = 18;
export const RUSH_WINDOW_MS = 1600;

export const ZONES: ZoneMeta[] = [
  {
    id: 'ears',
    name: 'Уши',
    subtitle: 'терморегуляция и сосуды',
    recommendedTools: ['hands', 'thermal'],
  },
  {
    id: 'feet',
    name: 'Подошвы и когти',
    subtitle: 'состояние рогового башмака',
    recommendedTools: ['hands', 'hoof_pick', 'thermal'],
  },
  {
    id: 'trunk',
    name: 'Хобот и слизистые',
    subtitle: 'дыхание и влажность',
    recommendedTools: ['hands', 'swab', 'thermal'],
  },
  {
    id: 'flanks',
    name: 'Бока и складки кожи',
    subtitle: 'упитанность и паразиты',
    recommendedTools: ['hands', 'swab', 'thermal'],
  },
  {
    id: 'tail',
    name: 'Хвост и крестец',
    subtitle: 'общий тонус',
    recommendedTools: ['hands', 'thermal'],
  },
];

export const TOOLS: ToolMeta[] = [
  {
    id: 'hands',
    name: 'Осмотр глазами и руками',
    shortName: 'Осмотр руками',
    subtitle: 'базовый контакт',
    shortcut: '1',
    invasiveness: 'gentle',
    calmnessLabel: 'Успокаивает и снижает стресс',
  },
  {
    id: 'thermal',
    name: 'Тепловизор / пирометр',
    shortName: 'Тепловизор',
    subtitle: 'замер температуры ушей и конечностей',
    shortcut: '2',
    invasiveness: 'non_contact',
    calmnessLabel: 'Бесконтактный замер',
  },
  {
    id: 'hoof_pick',
    name: 'Копытный крючок и щуп',
    shortName: 'Крючок и щуп',
    subtitle: 'проверка подошвы',
    shortcut: '3',
    invasiveness: 'invasive',
    calmnessLabel: 'Требует спокойного темпа',
  },
  {
    id: 'swab',
    name: 'Пробирка для соскоба / мазка',
    shortName: 'Пробирка',
    subtitle: 'сбор пробы для эколаборатории',
    shortcut: '4',
    invasiveness: 'moderate',
    calmnessLabel: 'Деликатный забор пробы',
  },
];

export const CONDITIONS: Record<ConditionId, ConditionProfile> = {
  ear_overheat: {
    id: 'ear_overheat',
    title: 'Локальный перегрев ушной раковины',
    shortSummary: 'Повышенная температура сосудистой сети уха при нормальных остальных показателях.',
    clinicalExplanation:
      'Пирометр зафиксировал локальный перегрев в области ушных вен (37,6 °С при полевой норме 33,0–35,0 °С), а тактильный осмотр подтвердил тёплую раковину и учащённое обмахивание.',
    careRecommendation:
      'Перевести Марго под теневой навес, провести мягкое орошение тыльной стороны ушей прохладной водой и обеспечить свободный доступ к воде.',
    keyZone: 'ears',
    keyTools: ['thermal'],
  },
  sole_dryness: {
    id: 'sole_dryness',
    title: 'Сухость подошвы после грунта',
    shortSummary: 'Поверхностная сухость и микротрещины роговой подушки на плотном грунте.',
    clinicalExplanation:
      'Проверка копытным крючком и щупом выявила пересушенный роговой слой подошвы с неглубокими трещинами и уплотнённой глиной в борозде без признаков воспаления.',
    careRecommendation:
      'Бережно очистить борозды, нанести увлажняющий ланолиновый бальзам и временно перевести выгул на мягкий песчаный участок.',
    keyZone: 'feet',
    keyTools: ['hoof_pick'],
  },
  skin_irritation: {
    id: 'skin_irritation',
    title: 'Раздражение складки кожи',
    shortSummary: 'Локальное шелушение и чувствительность кожной складки на боку.',
    clinicalExplanation:
      'Лабораторный соскоб и визуальный осмотр боковой складки выявили поверхностное раздражение эпидермиса от пыли и укусов насекомых без признаков паразитарного заражения.',
    careRecommendation:
      'Промыть складку тёплым антисептическим настоем, обработать мягким защитным составом и организовать глиняное купание.',
    keyZone: 'flanks',
    keyTools: ['swab'],
  },
  healthy: {
    id: 'healthy',
    title: 'Полностью здоровое состояние',
    shortSummary: 'Все осмотренные зоны в пределах физиологической нормы, отклонений нет.',
    clinicalExplanation:
      'Терморегуляция ушей, целостность подошвенной подушки, влажность хобота, кожа и общий тонус крестца соответствуют стабильной полевой норме.',
    careRecommendation:
      'Продолжать плановый режим содержания: веточный корм, чистая вода, песочная подстилка и ежедневный короткий контактный осмотр.',
    keyZone: null,
    keyTools: ['thermal', 'hoof_pick', 'swab'],
  },
};

export const CONDITION_ORDER: ConditionId[] = [
  'ear_overheat',
  'sole_dryness',
  'skin_irritation',
  'healthy',
];

export function getZoneMeta(zoneId: ZoneId): ZoneMeta {
  return ZONES.find((z) => z.id === zoneId) ?? ZONES[0];
}

export function getToolMeta(toolId: ToolId): ToolMeta {
  return TOOLS.find((t) => t.id === toolId) ?? TOOLS[0];
}

/**
 * Generates 3 unique Russian clinical conclusion cards containing the actual condition
 * plus 2 distractors in a deterministic-per-case order.
 */
export function buildConclusionOptions(conditionId: ConditionId, seed: number): ConditionId[] {
  const distractors = CONDITION_ORDER.filter((id) => id !== conditionId);
  const startIdx = Math.abs(seed) % distractors.length;
  const picked: ConditionId[] = [
    conditionId,
    distractors[startIdx],
    distractors[(startIdx + 1) % distractors.length],
  ];

  // Deterministic rotation so the right answer isn't always first
  const shift = Math.abs(seed + 1) % picked.length;
  return [
    picked[shift % 3],
    picked[(shift + 1) % 3],
    picked[(shift + 2) % 3],
  ];
}

export function pickRandomCondition(
  previousCondition?: ConditionId,
  randomFn: () => number = Math.random
): ConditionId {
  const pool = previousCondition
    ? CONDITION_ORDER.filter((id) => id !== previousCondition)
    : CONDITION_ORDER;
  const idx = Math.floor(randomFn() * pool.length) % pool.length;
  return pool[idx];
}

export function createClinicSession(options?: {
  caseNumber?: number;
  conditionId?: ConditionId;
  previousCondition?: ConditionId;
  randomFn?: () => number;
}): ClinicSessionState {
  const caseNumber = options?.caseNumber ?? 1;
  const conditionId =
    options?.conditionId ??
    pickRandomCondition(options?.previousCondition, options?.randomFn);
  const conclusionOptions = buildConclusionOptions(conditionId, caseNumber * 7 + conditionId.length);

  return {
    caseNumber,
    conditionId,
    conclusionOptions,
    selectedTool: 'hands',
    selectedZone: null,
    calmness: INITIAL_CALMNESS,
    elephantSteppedAway: false,
    inspections: [],
    inspectedZones: [],
    handContactZones: [],
    rewardsGiven: 0,
    nextTreat: 'apple',
    lastActionTimestampMs: null,
    selectedConclusion: null,
    submittedReport: null,
  };
}

interface ReadingOutcome {
  measurement: string;
  note: string;
  severity: FindingSeverity;
  isKeyClue: boolean;
}

export function evaluateZoneReading(
  conditionId: ConditionId,
  zoneId: ZoneId,
  toolId: ToolId
): ReadingOutcome {
  // Handle clearly mismatched tool-zone combinations gracefully with educational feedback
  if (toolId === 'hoof_pick' && zoneId !== 'feet') {
    return {
      measurement: 'Нецелевая зона',
      note: 'Копытный крючок предназначен для роговой подошвы и когтей — на этой области инструмент вызывает лишнее беспокойство.',
      severity: 'unsuitable',
      isKeyClue: false,
    };
  }

  // Condition-specific findings
  if (conditionId === 'ear_overheat' && zoneId === 'ears') {
    if (toolId === 'thermal') {
      return {
        measurement: '37,6 °С (повышена)',
        note: 'Выраженный локальный нагрев сосудистой сети тыльной поверхности уха при норме 33,0–35,0 °С.',
        severity: 'notable',
        isKeyClue: true,
      };
    }
    if (toolId === 'hands') {
      return {
        measurement: 'Тёплый край уха',
        note: 'Ушная раковина заметно теплее обычного, сосуды наполнены, Марго чаще обмахивается. Стоит измерить температуру пирометром.',
        severity: 'notable',
        isKeyClue: false,
      };
    }
    if (toolId === 'swab') {
      return {
        measurement: 'Проба чистая',
        note: 'Поверхностный мазок с кожи уха без воспалительного экссудата и паразитов; заметна лишь повышенная теплоотдача.',
        severity: 'normal',
        isKeyClue: false,
      };
    }
  }

  if (conditionId === 'sole_dryness' && zoneId === 'feet') {
    if (toolId === 'hoof_pick') {
      return {
        measurement: 'Сухие трещины 2 мм',
        note: 'Роговая подушка пересушена после плотного грунта, в бороздах когтей плотная глина; глубокого воспаления и болезненности нет.',
        severity: 'notable',
        isKeyClue: true,
      };
    }
    if (toolId === 'hands') {
      return {
        measurement: 'Шероховатая роговица',
        note: 'Край рогового башмака сухой на ощупь, видны тонкие чешуйки. Необходима проверка копытным крючком и щупом.',
        severity: 'notable',
        isKeyClue: false,
      };
    }
    if (toolId === 'thermal') {
      return {
        measurement: '31,4 °С (норма)',
        note: 'Температура венчика и подошвы симметричная, признаков острого воспаления или пульсации нет.',
        severity: 'normal',
        isKeyClue: false,
      };
    }
    if (toolId === 'swab') {
      return {
        measurement: 'Пыль и глина',
        note: 'В пробе с когтевой борозды преобладает сухая минеральная пыль, грибкового налёта не обнаружено.',
        severity: 'normal',
        isKeyClue: false,
      };
    }
  }

  if (conditionId === 'skin_irritation' && zoneId === 'flanks') {
    if (toolId === 'swab') {
      return {
        measurement: 'Проба: раздражение',
        note: 'Соскоб для эколаборатории подтвердил поверхностное раздражение складки от пыли и насекомых; эктопаразиты не выявлены.',
        severity: 'notable',
        isKeyClue: true,
      };
    }
    if (toolId === 'hands') {
      return {
        measurement: 'Чувствительная складка',
        note: 'Упитанность в норме, но в нижней складке бока заметно лёгкое покраснение и шелушение. Рекомендуется взять соскоб пробиркой.',
        severity: 'notable',
        isKeyClue: false,
      };
    }
    if (toolId === 'thermal') {
      return {
        measurement: '35,2 °С (слегка тёплая)',
        note: 'Умеренное локальное потепление в кожной складке без признаков глубокого отёка.',
        severity: 'notable',
        isKeyClue: false,
      };
    }
  }

  // Healthy / normal baseline readings per zone + tool
  const normalReadings: Record<ZoneId, Record<Exclude<ToolId, 'hoof_pick'>, { measurement: string; note: string }>> = {
    ears: {
      hands: {
        measurement: 'Мягкие, эластичные',
        note: 'Ушные раковины чистые, без ссадин и отёков; ритм обмахивания ровный и спокойный.',
      },
      thermal: {
        measurement: '33,8 °С (норма)',
        note: 'Равномерная терморегуляция по всей сосудистой сетке уха, перегрева не выявлено.',
      },
      swab: {
        measurement: 'Проба в норме',
        note: 'Кожная микрофлора за ушной раковиной чистая, следов раздражения нет.',
      },
    },
    feet: {
      hands: {
        measurement: 'Ровный роговой край',
        note: 'Опора равномерная, когти целые, видимых сколов и отёка венчика не отмечено.',
      },
      thermal: {
        measurement: '31,1 °С (норма)',
        note: 'Температура всех четырёх конечностей симметричная, воспалительных очагов нет.',
      },
      swab: {
        measurement: 'Поверхность чистая',
        note: 'Мазок с когтевого валика без патогенного налёта и признаков мацерации.',
      },
    },
    trunk: {
      hands: {
        measurement: 'Дыхание ровное',
        note: 'Хобот подвижный, слизистая влажная и чистая, дыхание глубокое без хрипов.',
      },
      thermal: {
        measurement: '34,4 °С (норма)',
        note: 'Температура в области хобота и носовых ходов стабильная, в пределах нормы.',
      },
      swab: {
        measurement: 'Слизистая чистая',
        note: 'Проба со слизистой хобота прозрачная, влажность достаточная, примесей нет.',
      },
    },
    flanks: {
      hands: {
        measurement: 'Упитанность 7/10',
        note: 'Складки кожи чистые и упругие, подкожный слой равномерный, беспокойства при касании нет.',
      },
      thermal: {
        measurement: '34,1 °С (норма)',
        note: 'Тепловая карта боковой поверхности равномерная, очагов воспаления нет.',
      },
      swab: {
        measurement: 'Проба чистая',
        note: 'Лабораторный соскоб из складки кожи не выявил паразитов и признаков раздражения.',
      },
    },
    tail: {
      hands: {
        measurement: 'Тонус стабильный',
        note: 'Хвост подвижный, кисть сохранна, область крестца спокойная и безболезненная.',
      },
      thermal: {
        measurement: '33,9 °С (норма)',
        note: 'Показатели температуры в области крестца в пределах физиологической нормы.',
      },
      swab: {
        measurement: 'Проба в норме',
        note: 'Поверхностный мазок без отклонений, кожа крестца чистая и сухая.',
      },
    },
  };

  if (toolId === 'hoof_pick' && zoneId === 'feet') {
    return {
      measurement: 'Подошва плотная',
      note: 'Роговая подушка упругая, без глубоких трещин и инородных включений; борозды чистые.',
      severity: 'normal',
      isKeyClue: false,
    };
  }

  const normal = normalReadings[zoneId][toolId as Exclude<ToolId, 'hoof_pick'>];
  return {
    measurement: normal.measurement,
    note: normal.note,
    severity: 'normal',
    isKeyClue: false,
  };
}

export function calculateCalmnessDelta(params: {
  toolId: ToolId;
  zoneId: ZoneId;
  hasPriorHandContact: boolean;
  wasRushed: boolean;
}): number {
  const { toolId, zoneId, hasPriorHandContact, wasRushed } = params;

  if (toolId === 'hands') {
    return wasRushed ? -2 : 4;
  }

  if (toolId === 'thermal') {
    return wasRushed ? -9 : -4;
  }

  if (toolId === 'hoof_pick') {
    const unsuitablePenalty = zoneId !== 'feet' ? -5 : 0;
    if (wasRushed) {
      return -18 + unsuitablePenalty;
    }
    return (hasPriorHandContact ? -8 : -12) + unsuitablePenalty;
  }

  // swab
  if (wasRushed) {
    return -15;
  }
  return hasPriorHandContact ? -6 : -10;
}

export function clampCalmness(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getCalmnessStatus(calmness: number, steppedAway: boolean): {
  label: string;
  tone: 'calm' | 'caution' | 'alert';
} {
  if (steppedAway || calmness < CALMNESS_STEP_AWAY_THRESHOLD) {
    return { label: 'Отступила — нужна пауза', tone: 'alert' };
  }
  if (calmness < 55) {
    return { label: 'Насторожена', tone: 'caution' };
  }
  if (calmness < 80) {
    return { label: 'Спокойна', tone: 'calm' };
  }
  return { label: 'Доверяет осмотру', tone: 'calm' };
}

export interface InspectionResult {
  nextState: ClinicSessionState;
  blockedByStress: boolean;
  entry: InspectionLogEntry | null;
  triggeredStepAway: boolean;
}

export function applyInspection(
  state: ClinicSessionState,
  zoneId: ZoneId,
  nowMs: number
): InspectionResult {
  if (state.elephantSteppedAway || state.submittedReport) {
    return {
      nextState: state,
      blockedByStress: state.elephantSteppedAway,
      entry: null,
      triggeredStepAway: false,
    };
  }

  const toolId = state.selectedTool;
  const wasRushed =
    state.lastActionTimestampMs !== null &&
    nowMs - state.lastActionTimestampMs < RUSH_WINDOW_MS;

  const hasPriorHandContact = state.handContactZones.includes(zoneId);
  const calmnessDelta = calculateCalmnessDelta({
    toolId,
    zoneId,
    hasPriorHandContact,
    wasRushed,
  });

  const nextCalmness = clampCalmness(state.calmness + calmnessDelta);
  const triggeredStepAway = nextCalmness < CALMNESS_STEP_AWAY_THRESHOLD;

  const reading = evaluateZoneReading(state.conditionId, zoneId, toolId);
  const stepNumber = state.inspections.length + 1;

  const entry: InspectionLogEntry = {
    id: `step-${stepNumber}-${zoneId}-${toolId}`,
    stepNumber,
    zoneId,
    toolId,
    measurement: reading.measurement,
    note: reading.note,
    severity: reading.severity,
    calmnessDelta,
    wasRushed,
    isKeyClue: reading.isKeyClue,
  };

  const inspectedZones = state.inspectedZones.includes(zoneId)
    ? state.inspectedZones
    : [...state.inspectedZones, zoneId];

  const handContactZones =
    toolId === 'hands' && !state.handContactZones.includes(zoneId)
      ? [...state.handContactZones, zoneId]
      : state.handContactZones;

  return {
    nextState: {
      ...state,
      selectedZone: zoneId,
      calmness: nextCalmness,
      elephantSteppedAway: triggeredStepAway,
      inspections: [entry, ...state.inspections],
      inspectedZones,
      handContactZones,
      lastActionTimestampMs: nowMs,
    },
    blockedByStress: false,
    entry,
    triggeredStepAway,
  };
}

export interface RewardResult {
  nextState: ClinicSessionState;
  treatUsed: TreatType;
  calmnessGain: number;
  resumedFromStepAway: boolean;
}

export function applyReward(state: ClinicSessionState, nowMs: number): RewardResult {
  const treatUsed = state.nextTreat;
  const nextCalmness = clampCalmness(state.calmness + REWARD_CALMNESS_GAIN);
  const calmnessGain = nextCalmness - state.calmness;
  const stillSteppedAway = state.elephantSteppedAway && nextCalmness < CALMNESS_RESUME_THRESHOLD;
  const resumedFromStepAway = state.elephantSteppedAway && !stillSteppedAway;

  return {
    nextState: {
      ...state,
      calmness: nextCalmness,
      elephantSteppedAway: stillSteppedAway,
      rewardsGiven: state.rewardsGiven + 1,
      nextTreat: treatUsed === 'apple' ? 'browse' : 'apple',
      lastActionTimestampMs: nowMs,
    },
    treatUsed,
    calmnessGain,
    resumedFromStepAway,
  };
}

export interface ProtocolReadiness {
  contactEstablished: boolean;
  diagnosticCheckDone: boolean;
  keyClueFound: boolean;
  readyForConclusion: boolean;
  hintText: string;
}

export function getProtocolReadiness(state: ClinicSessionState): ProtocolReadiness {
  const contactEstablished = state.handContactZones.length > 0;
  const instrumentalChecks = state.inspections.filter(
    (item) => item.toolId !== 'hands' && item.severity !== 'unsuitable'
  );
  const diagnosticCheckDone = instrumentalChecks.length > 0;
  const keyClueFound = state.inspections.some((item) => item.isKeyClue);

  const condition = CONDITIONS[state.conditionId];

  if (condition.id === 'healthy') {
    const enoughZones = state.inspectedZones.length >= 3 && diagnosticCheckDone;
    return {
      contactEstablished,
      diagnosticCheckDone,
      keyClueFound: enoughZones,
      readyForConclusion: enoughZones,
      hintText: enoughZones
        ? 'Данных достаточно — выберите заключение и сдайте лист осмотра.'
        : 'Осмотрите минимум 3 зоны, включая хотя бы один замер прибором, чтобы уверенно оценить состояние.',
    };
  }

  const readyForConclusion =
    keyClueFound || (state.inspectedZones.length >= 3 && diagnosticCheckDone);

  let hintText = 'Осмотрите зоны с помощью инструментов, чтобы собрать данные для листа осмотра.';
  if (keyClueFound) {
    hintText = 'Ключевой признак зафиксирован — выберите заключение и сдайте лист осмотра.';
  } else if (readyForConclusion) {
    hintText = 'Вы можете оформить заключение или уточнить данные дополнительным прибором.';
  } else if (!contactEstablished) {
    hintText = 'Начните с осмотра глазами и руками, затем уточните состояние приборами.';
  }

  return {
    contactEstablished,
    diagnosticCheckDone,
    keyClueFound,
    readyForConclusion,
    hintText,
  };
}

export function submitClinicReport(
  state: ClinicSessionState,
  chosenConditionId: ConditionId,
  steppedAwayCount: number
): ClinicSessionState {
  const readiness = getProtocolReadiness(state);
  const isCorrect = chosenConditionId === state.conditionId;

  let protocolScore = 0;
  if (isCorrect) protocolScore += 55;
  if (readiness.keyClueFound) protocolScore += 20;
  if (readiness.contactEstablished) protocolScore += 10;
  if (state.calmness >= 60) protocolScore += 15;
  else if (state.calmness >= 35) protocolScore += 8;

  protocolScore = Math.max(0, Math.min(100, protocolScore - steppedAwayCount * 5));

  const evaluation: ReportEvaluation = {
    chosenConditionId,
    actualConditionId: state.conditionId,
    isCorrect,
    protocolScore,
    zonesInspectedCount: state.inspectedZones.length,
    keyClueFound: readiness.keyClueFound,
    finalCalmness: state.calmness,
    rewardsGiven: state.rewardsGiven,
    steppedAwayCount,
  };

  return {
    ...state,
    selectedConclusion: chosenConditionId,
    submittedReport: evaluation,
  };
}
