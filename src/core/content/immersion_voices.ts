import type { VoiceClip } from '../voiceCatalog';

const COACH_TONE =
  'Narradora carinhosa, calma e encorajadora de história infantil brasileira, guiando a criança com gentileza.';
const VILLAIN_TONE =
  'Vilão de desenho animado de suspense infantil brasileiro: voz grave, misteriosa e expressiva para dar um friozinho na barriga lúdico, sem ser agressivo.';

function clip(
  id: string,
  speaker: VoiceClip['speaker'],
  tone: string,
  text: string
): VoiceClip {
  return { id, filename: `${id}.mp3`, speaker, tone, text };
}

/**
 * 18 falas de imersão:
 * - 10 orientações/incentivos da Narradora (`coach_*`)
 * - 8 provocações/alertas lúdicos dos inimigos (`villain_*`)
 */
export const IMMERSION_VOICES: Record<string, VoiceClip> = {
  // === NARRADORA GUIA ===
  coach_stay_calm: clip(
    'coach_stay_calm',
    'Narrador',
    COACH_TONE,
    'Calma, você consegue! Corra e se abaixe atrás de um abrigo!'
  ),
  coach_throw_item: clip(
    'coach_throw_item',
    'Narrador',
    COACH_TONE,
    'Você está com um objeto na mão! Toque longe do perigo para jogar e distrair!'
  ),
  coach_tap_hit: clip(
    'coach_tap_hit',
    'Narrador',
    COACH_TONE,
    'Toque na tela ou aperte bater para acionar esse objeto!'
  ),
  coach_distracted: clip(
    'coach_distracted',
    'Narrador',
    COACH_TONE,
    'Isso! Deu certo! Aproveite agora que o caminho abriu!'
  ),
  coach_good_hide: clip(
    'coach_good_hide',
    'Narrador',
    'Sussurro gentil, calmo e orgulhoso, como quem comemora baixinho com a criança.',
    'Shhh... muito bem! Continue bem escondidinho até o perigo passar!'
  ),
  coach_go_exit: clip(
    'coach_go_exit',
    'Narrador',
    COACH_TONE,
    'A saída já está aberta! Siga a luz azul para avançar!'
  ),
  coach_camera_tip: clip(
    'coach_camera_tip',
    'Narrador',
    COACH_TONE,
    'Dica: arraste o dedo na tela ou use os botões da câmera para olhar ao redor!'
  ),
  coach_observe: clip(
    'coach_observe',
    'Narrador',
    COACH_TONE,
    'Respire fundo! Observe por onde o perigo passa e escolha o melhor esconderijo!'
  ),
  coach_courage: clip(
    'coach_courage',
    'Narrador',
    COACH_TONE,
    'Você está indo muito bem! Use sua inteligência, você tem muita coragem!'
  ),
  coach_retry_encourage: clip(
    'coach_retry_encourage',
    'Narrador',
    COACH_TONE,
    'Não desanime! Agora você já sabe o segredo. Respire fundo e tente de novo!'
  ),

  // === VILÕES / MONSTROS ===
  villain_thief_patrol: clip(
    'villain_thief_patrol',
    'Vilão',
    VILLAIN_TONE,
    'Psiu... ouvi um barulho! Quem tá aí?'
  ),
  villain_thief_spot: clip(
    'villain_thief_spot',
    'Vilão',
    VILLAIN_TONE,
    'Ei! Para aí! Eu te vi!'
  ),
  villain_kidnapper_lure: clip(
    'villain_kidnapper_lure',
    'Vilão',
    'Voz baixa, misteriosa e suspeita de vilão de conto infantil.',
    'Ei, criança... vem cá um pouquinho...'
  ),
  villain_sackman_listen: clip(
    'villain_sackman_listen',
    'Vilão',
    'Voz rouca e arrastada de bicho-papão de história folclórica infantil.',
    'Huuuum... tô ouvindo passinhos por aqui...'
  ),
  villain_lurer_bait: clip(
    'villain_lurer_bait',
    'Vilão',
    'Voz melosa e suspeita de enganador de conto infantil (estilo Pinóquio).',
    'Vem cá, pequeno... tem doce fresquinho aqui!'
  ),
  villain_wizard_laugh: clip(
    'villain_wizard_laugh',
    'Vilão',
    'Risada teatral divertida e misteriosa de feiticeiro de desenho animado.',
    'Muahaha! Ninguém escapa das minhas sombras!'
  ),
  villain_monster_growl: clip(
    'villain_monster_growl',
    'Vilão',
    'Rosnado teatral grave e assustador de monstro infantil.',
    'Grrrrrr... sai de trás daí!'
  ),
  villain_alert_found: clip(
    'villain_alert_found',
    'Vilão',
    'Susto teatral rápido de pique-esconde sombrio infantil.',
    'Achou! Peguei você!'
  ),
};
