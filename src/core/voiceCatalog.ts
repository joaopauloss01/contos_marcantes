/**
 * Catálogo central de clipes de voz em Português do Brasil (/audio/pt-br/<filename>).
 * Enquanto os arquivos .mp3 não estiverem presentes em `public/audio/pt-br/manifest.json`,
 * o jogo não faz requests 404 nem força a voz robótica do navegador automaticamente.
 */

import { IMMERSION_VOICES } from './content/immersion_voices';
import { PHASE_03_04_VOICES } from './content/phase03_04_voices';
import { PHASE_05_11_VOICES } from './content/phase05_11_voices';

export interface VoiceClip {
  id: string;
  filename: string;
  speaker: 'Narrador' | 'Léo/Lia' | 'Pais' | 'Policial Helena' | 'Palavra' | 'Vilão';
  tone: string;
  text: string;
}

export const VOICE_CLIPS: Record<string, VoiceClip> = {
  ...IMMERSION_VOICES,
  ...PHASE_03_04_VOICES,
  ...PHASE_05_11_VOICES,
  // === PRÓLOGO ===
  prologue_stay_close: {
    id: 'prologue_stay_close',
    filename: 'prologue_stay_close.mp3',
    speaker: 'Pais',
    tone: 'Carinhoso, firme e acolhedor, fim de tarde em família na praça.',
    text: 'Fique sempre bem pertinho da gente, tá? Nada de se esconder nem se afastar aqui na praça!',
  },
  prologue_warn: {
    id: 'prologue_warn',
    filename: 'prologue_warn.mp3',
    speaker: 'Pais',
    tone: 'Repreensão carinhosa de pai e mãe preocupados, sem gritar com agressividade.',
    text: 'Ei! Eu falei nada de esconde-esconde! Venha logo e fique bem atrás de mim!',
  },
  prologue_lost: {
    id: 'prologue_lost',
    filename: 'prologue_lost.mp3',
    speaker: 'Léo/Lia',
    tone: 'Risadinha baixinha que vira surpresa, arrependimento e medinho.',
    text: 'Hihi, não me acharam... Ué? Mamãe? Papai? Eles foram embora! Eu não devia ter desobedecido... já ficou de noite!',
  },
  prologue_beacon: {
    id: 'prologue_beacon',
    filename: 'prologue_beacon.mp3',
    speaker: 'Narrador',
    tone: 'Acolhedor, calmo e encorajador, como quem conta uma história.',
    text: 'Não tenha medo! Lembre do que seus pais falaram: siga a luz azul girando da Delegacia de Polícia!',
  },

  // === FASE 1 — OS LADRÕES DA RUA ===
  phase01_intro: {
    id: 'phase01_intro',
    filename: 'phase01_intro.mp3',
    speaker: 'Léo/Lia',
    tone: 'Baixinho, alerta mas corajoso.',
    text: 'Ih, são ladrões na rua! Preciso ficar atrás dos carros e jogar uma pedra bem longe para despistar as lanternas!',
  },
  phase01_pickup_stone: {
    id: 'phase01_pickup_stone',
    filename: 'phase01_pickup_stone.mp3',
    speaker: 'Narrador',
    tone: 'Simpático e claro para crianças.',
    text: 'Boa! Você pegou uma pedra! Clique onde quer jogar para fazer barulho longe dos ladrões.',
  },
  phase01_caught: {
    id: 'phase01_caught',
    filename: 'phase01_caught.mp3',
    speaker: 'Narrador',
    tone: 'Leve e gentil, nunca assustador ou punitivo.',
    text: 'Opa! A lanterna te viu! Lembre de ficar atrás de um carro, muro ou arbusto. Vamos tentar de novo com calma!',
  },
  phase01_victory: {
    id: 'phase01_victory',
    filename: 'phase01_victory.mp3',
    speaker: 'Narrador',
    tone: 'Alegre, orgulhoso e vibrante.',
    text: 'Muito bem! Você despistou os ladrões da rua e ganhou uma figurinha no Diário de Coragem!',
  },

  // === PALAVRAS DE ALFABETIZAÇÃO ===
  word_pai: { id: 'word_pai', filename: 'word_pai.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Pai.' },
  word_mae: { id: 'word_mae', filename: 'word_mae.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Mãe.' },
  word_aqui: { id: 'word_aqui', filename: 'word_aqui.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Aqui.' },
  word_medo: { id: 'word_medo', filename: 'word_medo.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Medo.' },
  word_pedra: { id: 'word_pedra', filename: 'word_pedra.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Pedra.' },
  word_luz: { id: 'word_luz', filename: 'word_luz.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Luz.' },
  word_carro: { id: 'word_carro', filename: 'word_carro.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Carro.' },
  word_caixa: { id: 'word_caixa', filename: 'word_caixa.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Caixa.' },
  word_pare: { id: 'word_pare', filename: 'word_pare.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Pare.' },
  word_saida: { id: 'word_saida', filename: 'word_saida.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Saída.' },
  word_policia: { id: 'word_policia', filename: 'word_policia.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Polícia.' },
  word_abaixar: { id: 'word_abaixar', filename: 'word_abaixar.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Abaixar.' },
  word_jogar: { id: 'word_jogar', filename: 'word_jogar.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Jogar.' },
  word_correr: { id: 'word_correr', filename: 'word_correr.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Correr.' },
  word_pular: { id: 'word_pular', filename: 'word_pular.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Pular.' },
  word_silencio: { id: 'word_silencio', filename: 'word_silencio.mp3', speaker: 'Palavra', tone: 'Sussurrada, clara e pausada.', text: 'Silêncio.' },
  word_latao: { id: 'word_latao', filename: 'word_latao.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Latão.' },
  word_lixeira: { id: 'word_lixeira', filename: 'word_lixeira.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Lixeira.' },
  word_muro: { id: 'word_muro', filename: 'word_muro.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Muro.' },
  word_arvore: { id: 'word_arvore', filename: 'word_arvore.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Árvore.' },
  word_arbusto: { id: 'word_arbusto', filename: 'word_arbusto.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Arbusto.' },
  word_escondido: { id: 'word_escondido', filename: 'word_escondido.mp3', speaker: 'Palavra', tone: 'Animada e suave.', text: 'Escondido!' },

  // === FASE 2 — O CACHORRO LOUCO ===
  phase02_intro: {
    id: 'phase02_intro',
    filename: 'phase02_intro.mp3',
    speaker: 'Léo/Lia',
    tone: 'Sussurro calmo e atento ao ouvir um latido ao longe.',
    text: 'Um cachorro bravo! Melhor andar em silêncio, pular as folhas secas e jogar um osso para longe!',
  },
  phase02_pickup_bone: {
    id: 'phase02_pickup_bone',
    filename: 'phase02_pickup_bone.mp3',
    speaker: 'Narrador',
    tone: 'Animado e didático.',
    text: 'Isso! Você pegou um osso! Jogue longe da saída para distrair o cachorro.',
  },
  phase02_pickup_stick: {
    id: 'phase02_pickup_stick',
    filename: 'phase02_pickup_stick.mp3',
    speaker: 'Narrador',
    tone: 'Animado e didático.',
    text: 'Boa! Um graveto! Jogue para o outro lado para o cachorro ir buscar.',
  },
  phase02_caught: {
    id: 'phase02_caught',
    filename: 'phase02_caught.mp3',
    speaker: 'Narrador',
    tone: 'Gentil, calmo e acolhedor.',
    text: 'Opa! O cachorro te ouviu! Mantenha a calma, ande em silêncio e pule as folhas secas e a cerca!',
  },
  phase02_victory: {
    id: 'phase02_victory',
    filename: 'phase02_victory.mp3',
    speaker: 'Narrador',
    tone: 'Vibrante e orgulhoso.',
    text: 'Mandou muito bem! Você manteve a calma, despistou o cachorro bravo e ganhou a página dois do Diário de Coragem!',
  },
  word_cao: { id: 'word_cao', filename: 'word_cao.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Cão.' },
  word_chao: { id: 'word_chao', filename: 'word_chao.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Chão.' },
  word_calma: { id: 'word_calma', filename: 'word_calma.mp3', speaker: 'Palavra', tone: 'Calma e clara.', text: 'Calma.' },
  word_osso: { id: 'word_osso', filename: 'word_osso.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Osso.' },
  word_graveto: { id: 'word_graveto', filename: 'word_graveto.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Graveto.' },
  word_folhas: { id: 'word_folhas', filename: 'word_folhas.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Folhas.' },
  word_poca: { id: 'word_poca', filename: 'word_poca.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Poça.' },
  word_cerca: { id: 'word_cerca', filename: 'word_cerca.mp3', speaker: 'Palavra', tone: 'Clara e pausada.', text: 'Cerca.' },
};
