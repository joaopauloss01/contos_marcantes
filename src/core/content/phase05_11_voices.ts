import type { VoiceClip } from '../voiceCatalog';
import { PHASE_05_11_WORDS } from './phase05_11_words';

const clip = (id: string, speaker: VoiceClip['speaker'], tone: string, text: string): VoiceClip => ({
  id,
  filename: `${id}.mp3`,
  speaker,
  tone,
  text,
});

const CHILD_TONE = 'Atento e corajoso, com um leve friozinho na barriga.';
const CAUGHT_TONE = 'Leve e gentil, nunca assustador ou punitivo.';
const VICTORY_TONE = 'Alegre, orgulhoso e vibrante.';

const CLIPS: VoiceClip[] = [
  clip('phase05_intro', 'Léo/Lia', CHILD_TONE, 'Que túnel escuro! Tem um Rato Gigante lá na frente. Do que será que os ratos têm medo?'),
  clip('phase05_caught', 'Narrador', CAUGHT_TONE, 'Opa! O Rato Gigante te achou! Quando ele chegar perto, imite um gato. Vamos tentar de novo com calma!'),
  clip('phase05_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você miou com coragem, o Rato Gigante fugiu e você ganhou uma figurinha no Diário de Coragem!'),
  clip('phase06_intro', 'Léo/Lia', CHILD_TONE, 'É o Monstro do Saco! Quando a orelha acender, eu viro estátua!'),
  clip('phase06_caught', 'Narrador', CAUGHT_TONE, 'Opa! O Monstro do Saco te ouviu! Quando a orelha acender, fique bem quietinho. Vamos tentar de novo com calma!'),
  clip('phase06_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você esperou a hora certa e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase07_intro', 'Léo/Lia', CHILD_TONE, 'É o Chupa-Cabra da história do vovô! Dizem que ele odeia luz forte...'),
  clip('phase07_caught', 'Narrador', CAUGHT_TONE, 'Opa! O Chupa-Cabra te achou! Faça um som longe do poste e depois acenda a luz. Vamos tentar de novo com calma!'),
  clip('phase07_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você escapou do Chupa-Cabra e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase08_intro', 'Léo/Lia', CHILD_TONE, 'Um estranho está oferecendo doces. Eu digo não! Vou passar abaixado, sem tocar em nada!'),
  clip('phase08_caught', 'Narrador', CAUGHT_TONE, 'Opa! O estranho te viu! Não toque nos doces e passe por baixo das lonas. Vamos tentar de novo com calma!'),
  clip('phase08_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você disse não ao estranho e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase09_intro', 'Léo/Lia', CHILD_TONE, 'Uma Bolha gigante está tapando o portão! Ela é lenta e segue todo barulho. E se eu usar a água gelada?'),
  clip('phase09_caught', 'Narrador', CAUGHT_TONE, 'Opa! A Bolha te lambuzou! Leve a Bolha até a água gelada. Vamos tentar de novo com calma!'),
  clip('phase09_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você congelou a Bolha e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase10_intro', 'Léo/Lia', CHILD_TONE, 'A luz da Delegacia está pertinho! Se eu apagar as três velas, a magia do Feiticeiro acaba!'),
  clip('phase10_caught', 'Narrador', CAUGHT_TONE, 'Opa! O Feiticeiro te viu! Abaixe atrás das estátuas e distraia os corvos. Vamos tentar de novo com calma!'),
  clip('phase10_victory', 'Narrador', VICTORY_TONE, 'Muito bem! Você apagou as velas e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase11_intro', 'Léo/Lia', CHILD_TONE, 'A Delegacia está logo ali! Mas tem um disco voador no céu! Vou usar tudo o que aprendi!'),
  clip('phase11_caught', 'Narrador', CAUGHT_TONE, 'Opa! O feixe verde te achou! Abaixe em um abrigo e use a sirene. Vamos tentar de novo com calma!'),
  clip('phase11_victory', 'Narrador', VICTORY_TONE, 'Você conseguiu! Usou tudo o que aprendeu e chegou à Delegacia! Vamos entrar!'),
  clip('epilogue_welcome', 'Policial Helena', 'Acolhedora e calma.', 'Que bom que você chegou aqui! Você teve muita coragem! Tome um cobertor quentinho e um copo de água.'),
  clip('epilogue_call', 'Policial Helena', 'Acolhedora e calma.', 'Vamos ligar para casa? Toque nos cartões da mamãe e do papai.'),
  clip('epilogue_dial', 'Policial Helena', 'Acolhedora e calma.', 'Agora aperte os números do telefone, na ordem.'),
  clip('epilogue_reunion', 'Pais', 'Emocionados e carinhosos.', 'Meu amor! Que bom te abraçar! Você foi incrível!'),
  clip('epilogue_ending', 'Narrador', 'Carinhoso e tranquilo.', 'Quando temos calma, pensamos direito e pedimos ajuda, encontramos o caminho de volta para casa.'),
  ...Object.values(PHASE_05_11_WORDS).map((w) =>
    clip(`word_${w.key}`, 'Palavra', 'Clara e pausada.', `${w.spoken}.`)
  ),
];

/** Clipes de voz das Fases 5 a 11 e do Epílogo (somados a VOICE_CLIPS em voiceCatalog.ts). */
export const PHASE_05_11_VOICES: Record<string, VoiceClip> = Object.fromEntries(CLIPS.map((c) => [c.id, c]));
