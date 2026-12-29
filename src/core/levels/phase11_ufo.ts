import type { LevelDef } from '../types';
import { cover, frame, hop, pole, solid } from './helpers';

/**
 * Fase 11 (final) — O ET do Disco Voador (campinho em frente à Delegacia). Usa as 8 habilidades.
 * - Duas sondas patrulham; se veem a criança, chamam o disco. O feixe verde do disco acha quem não está abrigado.
 * - JOGAR pedra ou ASSOBIAR engana as sondas; IMITAR a sirene afasta o disco por alguns segundos.
 * - BATER no botão vermelho da praça espanta todos e abre o caminho até a porta da Delegacia.
 */
export const PHASE_11_UFO: LevelDef = {
  id: 'phase11',
  number: 11,
  totalPhases: 11,
  title: 'Fase 11 — O ET do Disco Voador',
  subtitle: 'Aperte o alarme e corra para a Delegacia!',
  mode: 'night',
  groundStyle: 'field',
  bounds: { minX: -12, maxX: 12, minZ: -35, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -33.0, w: 4.4, d: 2.2, labelWordKey: 'policia', initiallyOpen: false },
  exitNeeds: ['alarm'],
  exitOpenText: 'O alarme tocou! O disco voador fugiu para o CÉU! COR-RA para a PO-LÍ-CI-A!',
  exitClosedText: 'Primeiro aperte o botão vermelho no meio da praça!',
  obstacles: [
    ...frame({ halfW: 12, south: 12, north: -35, gapX: 0, gapW: 24, height: 1.4, color: '#475569' }).filter((o) => o.w > 0),
    solid('station-l', 'station', -7.4, -34.0, 9.6, 2.6, 4.6),
    solid('station-r', 'station', 7.4, -34.0, 9.6, 2.6, 4.6),

    // Cerca baixa do campinho: PULAR
    hop('fence', 'lowFence', 0, 4.6, 24, 0.6, 0.85, { color: '#e2e8f0', labelWordKey: 'cerca' }),
    solid('tree-1', 'tree', -10.0, 0.4, 1.8, 1.8, 4.8, { color: '#266b3f', labelWordKey: 'arvore' }),
    solid('tree-2', 'tree', 10.0, -2.0, 1.8, 1.8, 4.8, { color: '#1f5e36', labelWordKey: 'arvore' }),
    cover('bush-1', 'bush', 0, -1.4, 3.8, 1.3, 1.5, { color: '#166534', labelWordKey: 'arbusto' }),
    cover('bush-2', 'bush', -5.4, -11.0, 3.2, 1.3, 1.5, { color: '#14532d', labelWordKey: 'arbusto' }),
    cover('bush-3', 'bush', 5.4, -11.0, 3.2, 1.3, 1.5, { color: '#14532d', labelWordKey: 'arbusto' }),
    solid('tree-3', 'tree', -10.2, -21.0, 1.8, 1.8, 4.6, { color: '#266b3f', labelWordKey: 'arvore' }),
    solid('tree-4', 'tree', 10.2, -21.0, 1.8, 1.8, 4.6, { color: '#1f5e36', labelWordKey: 'arvore' }),
    cover('can-bin', 'trashBin', 10.6, -8.0, 1.2, 1.2, 1.2, { color: '#64748b', metalNoise: true, labelWordKey: 'lixeira' }),
  ],
  interactables: [
    { id: 'slide', kind: 'shelter', x: -8.6, z: -6.0, labelWordKey: 'escondido', promptWordKey: 'abaixar', promptText: 'A-BAI-XE embaixo do escorregador: o feixe verde não te acha!' },
    { id: 'bench-1', kind: 'shelter', x: 7.6, z: -6.0, text: 'BANCO', labelWordKey: 'escondido', promptWordKey: 'abaixar', promptText: 'A-BAI-XE embaixo do banco: o feixe verde não te acha!' },
    { id: 'bench-2', kind: 'shelter', x: -6.8, z: -15.0, text: 'BANCO', labelWordKey: 'escondido', promptWordKey: 'imitar', promptText: 'I-MI-TE a SI-RE-NE para o disco ir embora e vá ao botão!' },
    { id: 'bench-3', kind: 'shelter', x: 6.8, z: -15.0, text: 'BANCO', labelWordKey: 'escondido', promptWordKey: 'imitar', promptText: 'I-MI-TE a SI-RE-NE para o disco ir embora e vá ao botão!' },
    { id: 'prompt-whistle', kind: 'prompt', x: 9.6, z: 1.4, labelWordKey: 'assobiar', promptWordKey: 'assobiar', promptText: 'AS-SO-BI-E perto da árvore para enganar a sonda!' },
    {
      id: 'alarm', kind: 'alarmButton', x: 0, z: -18.0, labelWordKey: 'alarme',
      promptWordKey: 'bater', promptText: 'O botão do A-LAR-ME! Aperte BA-TER com CO-RA-GEM!',
      hit: {
        sound: 'alarm', label: 'UÓÓÓ!', color: '#ffffff', radius: 30, attracts: false, once: true,
        wordKey: 'policia', text: 'O alarme tocou! COR-RA para a PO-LÍ-CI-A!',
      },
    },
    { id: 'stone-1', kind: 'stone', x: -4.4, z: 7.6, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: 4.4, z: 1.6, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: -9.6, z: -12.6, labelWordKey: 'pedra' },
    { id: 'stone-4', kind: 'stone', x: 9.6, z: -12.6, labelWordKey: 'pedra' },
    { id: 'sign-policia', kind: 'sign', x: 3.4, z: -31.4, labelWordKey: 'policia', text: 'POLÍCIA', color: '#0284c7' },
  ],
  hazards: [
    { id: 'pud-1', kind: 'puddle', x: -4.2, z: -6.6, radius: 1.4, noiseRadius: 9 },
    { id: 'pud-2', kind: 'puddle', x: 4.2, z: -6.6, radius: 1.4, noiseRadius: 9 },
  ],
  streetLights: [
    pole(-11, 7.6, '#fcd34d', 22), pole(11, 2.6, '#fcd34d', 22), pole(-11, -14.6, '#fcd34d', 20), pole(11, -17.4, '#fcd34d', 20),
    pole(-5.6, -23.4, '#93c5fd', 26), pole(5.6, -23.4, '#93c5fd', 26),
  ],
  enemies: [
    {
      id: 'probe-1', kind: 'probe', name: 'Sonda da esquerda',
      waypoints: [{ x: -3.4, z: -3.8 }, { x: -9.8, z: -9.4 }, { x: -2.4, z: -13.4 }],
      patrolSpeed: 2.2, investigateSpeed: 3.4, chaseSpeed: 3.4,
      visionRange: 6.2, visionHalfAngleRad: 0.5, hearingRadius: 8,
      alertRate: 0.5, waypointWait: 1.0, investigateWait: 6, calls: 'ufo', chaseSound: 'chime',
      callText: 'A sonda te viu e chamou o disco! Saia daí ou A-BAI-XE num abrigo!',
      fleeTo: { x: -11, z: 10 }, fleeSpeed: 9,
    },
    {
      id: 'probe-2', kind: 'probe', name: 'Sonda da direita',
      waypoints: [{ x: 3.4, z: -13.4 }, { x: 9.0, z: -9.6 }, { x: 3.4, z: -3.8 }],
      patrolSpeed: 2.2, investigateSpeed: 3.4, chaseSpeed: 3.4,
      visionRange: 6.2, visionHalfAngleRad: 0.5, hearingRadius: 8,
      alertRate: 0.5, waypointWait: 1.0, investigateWait: 6, calls: 'ufo', chaseSound: 'chime',
      callText: 'A sonda te viu e chamou o disco! Saia daí ou A-BAI-XE num abrigo!',
      fleeTo: { x: 11, z: 10 }, fleeSpeed: 9,
    },
    {
      id: 'ufo', kind: 'ufo', name: 'Disco Voador',
      waypoints: [{ x: -1.8, z: -17.6 }, { x: 0, z: -15.8 }, { x: 1.8, z: -17.6 }, { x: 0, z: -19.6 }],
      patrolSpeed: 1.8, investigateSpeed: 3.2, chaseSpeed: 3.2,
      visionRange: 3.2, visionHalfAngleRad: Math.PI, hearingRadius: 0,
      alertRate: 0.55, waypointWait: 0.4, investigateWait: 3.5, staysOnRoute: true, flies: true,
      fleeTo: { x: 0, z: 26 }, fleeSpeed: 9,
    },
  ],
  activeSkills: ['crouch', 'sneak', 'run', 'jump', 'throw', 'whistle', 'mimic', 'hit'],
  whistle: {
    sound: 'whistle', label: 'FIU-FIU!', color: '#a3e635', radius: 16, attracts: true,
    wordKey: 'assobiar', text: 'FIU-FIU! As sondas vêm ver! Saia daí e dê a volta!',
  },
  mimic: {
    sound: 'siren', label: 'UII-UII!', color: '#38bdf8', radius: 24, attracts: false, scares: { seconds: 11, ids: ['ufo'] },
    wordKey: 'ceu', text: 'UII-UII! O disco se assustou e subiu! Vá até o botão vermelho!',
  },
  throwText: 'A PE-DRA voou! As sondas vão atrás do barulho!',
  throwLandText: 'TLEC! As sondas foram olhar! Passe pelo outro lado!',
  wordKeys: ['ceu', 'luz', 'coragem', 'policia', 'casa'],
  introSpeech: 'A Delegacia está logo ali! Mas tem um disco voador no céu! Vou usar tudo o que aprendi!',
  introBannerWordKey: 'coragem',
  hintText: 'I-MI-TE a SI-RE-NE, BA-TA no botão vermelho e COR-RA para a PO-LÍ-CI-A!',
  caughtHint: 'A-BAI-XE num abrigo quando o disco vier. A SI-RE-NE faz ele subir para o CÉU!',
  caughtTitle: 'Opa! O feixe verde te achou!',
  caughtEmoji: '🛸😮',
  showBeacon: true,
  beaconZ: -40,
  diaryEntry: {
    phaseNumber: 11,
    title: 'O ET do Disco Voador',
    antagonistName: 'ET do Disco Voador',
    badgeEmoji: '🛸🌟',
    badgeSubtitle: 'Você usou tudo o que aprendeu e chegou à Delegacia!',
    wordKeys: ['ceu', 'luz', 'coragem', 'policia', 'casa'],
    safetyTip: 'Você usou tudo o que aprendeu: atenção, calma, silêncio, esperteza e coragem. E conseguiu chegar a um lugar seguro!',
    safetyTipSyllables: 'A PO-LÍ-CI-A É UM LU-GAR SE-GU-RO PA-RA PE-DIR A-JU-DA.',
  },
};
