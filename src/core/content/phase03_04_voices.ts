import type { VoiceClip } from '../voiceCatalog';
import { PHASE_03_04_WORDS } from './phase03_04_words';

const clip = (id: string, speaker: VoiceClip['speaker'], tone: string, text: string): VoiceClip => ({
  id,
  filename: `${id}.mp3`,
  speaker,
  tone,
  text,
});

const CLIPS: VoiceClip[] = [
  clip('phase03_intro', 'Léo/Lia', 'Baixinho, atento e corajoso.', 'Melhor não ficar no meio da rua! Esses estranhos não parecem confiáveis!'),
  clip('phase03_caught', 'Narrador', 'Leve e gentil, nunca assustador ou punitivo.', 'Opa! Os estranhos te viram! Fique na calçada e abaixe atrás de um carro. Vamos tentar de novo com calma!'),
  clip('phase03_victory', 'Narrador', 'Alegre, orgulhoso e vibrante.', 'Muito bem! Você ficou longe dos estranhos e ganhou uma figurinha no Diário de Coragem!'),
  clip('phase04_intro', 'Léo/Lia', 'Sussurro com um leve friozinho na barriga.', 'Auuu! É o Lobo Mau, bem em frente à ponte! Preciso pensar no caminho mais esperto!'),
  clip('phase04_caught', 'Narrador', 'Leve e gentil, nunca assustador ou punitivo.', 'Opa! O Lobo te achou! Primeiro chame o Lobo para longe da ponte. Vamos tentar de novo com calma!'),
  clip('phase04_victory', 'Narrador', 'Alegre, orgulhoso e vibrante.', 'Muito bem! Você enganou o Lobo Mau e ganhou uma figurinha no Diário de Coragem!'),
  ...Object.values(PHASE_03_04_WORDS).map((w) =>
    clip(`word_${w.key}`, 'Palavra', 'Clara e pausada.', `${w.spoken}.`)
  ),
];

/** Clipes de voz das Fases 3 e 4 (somados a VOICE_CLIPS em voiceCatalog.ts). */
export const PHASE_03_04_VOICES: Record<string, VoiceClip> = Object.fromEntries(CLIPS.map((c) => [c.id, c]));
