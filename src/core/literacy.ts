import { PHASE_03_04_WORDS } from './content/phase03_04_words';
import { PHASE_05_11_WORDS } from './content/phase05_11_words';
import type { LiteracyWord, ReadingLevel } from './types';

export const LITERACY_WORDS: Record<string, LiteracyWord> = {
  ...PHASE_03_04_WORDS,
  ...PHASE_05_11_WORDS,
  pai: {
    key: 'pai',
    word: 'PAI',
    syllables: ['PAI'],
    icon: '👨',
    spoken: 'Pai',
    sentence: 'O PAI E A MÃE ES-TÃO BRIN-CAN-DO DE ES-CON-DE-ES-CON-DE.',
  },
  mae: {
    key: 'mae',
    word: 'MÃE',
    syllables: ['MÃE'],
    icon: '👩',
    spoken: 'Mãe',
    sentence: 'A MÃE EN-SI-NOU: PRO-CU-RE A LUZ A-ZUL.',
  },
  aqui: {
    key: 'aqui',
    word: 'AQUI',
    syllables: ['A', 'QUI'],
    icon: '📍',
    spoken: 'Aqui!',
    sentence: 'ES-CON-DA-SE A-QUI A-TRÁS DO AR-BUS-TO.',
  },
  medo: {
    key: 'medo',
    word: 'MEDO',
    syllables: ['ME', 'DO'],
    icon: '😟',
    spoken: 'Medo',
    sentence: 'FI-COU A NOI-TE! RES-PI-RE FUN-DO E SI-GA A LUZ.',
  },
  pedra: {
    key: 'pedra',
    word: 'PEDRA',
    syllables: ['PE', 'DRA'],
    icon: '🪨',
    spoken: 'Pedra',
    sentence: 'JO-GUE A PE-DRA PA-RA LON-GE DO CA-MI-NHO.',
  },
  luz: {
    key: 'luz',
    word: 'LUZ',
    syllables: ['LUZ'],
    icon: '🔦',
    spoken: 'Luz',
    sentence: 'FI-QUE FO-RA DA LUZ DA LAN-TER-NA!',
  },
  caixa: {
    key: 'caixa',
    word: 'CAIXA',
    syllables: ['CAI', 'XA'],
    icon: '📦',
    spoken: 'Caixa',
    sentence: 'A-BAI-XE A-TRÁS DA CAI-XA PA-RA SE ES-CON-DER.',
  },
  pare: {
    key: 'pare',
    word: 'PARE',
    syllables: ['PA', 'RE'],
    icon: '🛑',
    spoken: 'Pare',
    sentence: 'PA-RE E OL-HE AN-TES DE A-TRA-VES-SAR.',
  },
  saida: {
    key: 'saida',
    word: 'SAÍDA',
    syllables: ['SA', 'Í', 'DA'],
    icon: '🚪',
    spoken: 'Saída',
    sentence: 'SIGA A-TÉ A SA-Í-DA I-LU-MI-NA-DA.',
  },
  policia: {
    key: 'policia',
    word: 'POLÍCIA',
    syllables: ['PO', 'LÍ', 'CI', 'A'],
    icon: '🚓',
    spoken: 'Polícia',
    sentence: 'A LUZ A-ZUL É A DE-LE-GA-CI-A DE PO-LÍ-CI-A.',
  },
  abaixar: {
    key: 'abaixar',
    word: 'ABAIXAR',
    syllables: ['A', 'BAI', 'XAR'],
    icon: '🙈',
    spoken: 'Abaixar',
    sentence: 'A-PER-TE A-BAI-XAR PA-RA FI-CAR ES-CON-DI-DO.',
  },
  jogar: {
    key: 'jogar',
    word: 'JOGAR',
    syllables: ['JO', 'GAR'],
    icon: '🎯',
    spoken: 'Jogar',
    sentence: 'JO-GUE A PE-DRA ON-DE O LA-DRÃO VAI OU-VIR.',
  },
  correr: {
    key: 'correr',
    word: 'CORRER',
    syllables: ['COR', 'RER'],
    icon: '🏃',
    spoken: 'Correr',
    sentence: 'COR-RA QUAN-DO O CA-MI-NHO ES-TI-VER LI-VRE.',
  },
  pular: {
    key: 'pular',
    word: 'PULAR',
    syllables: ['PU', 'LAR'],
    icon: '🦘',
    spoken: 'Pular',
    sentence: 'PU-LE PA-RA DES-VI-AR DOS OBS-TÁ-CU-LOS.',
  },
  silencio: {
    key: 'silencio',
    word: 'SILÊNCIO',
    syllables: ['SI', 'LÊN', 'CIO'],
    icon: '🤫',
    spoken: 'Silêncio',
    sentence: 'AN-DE NA PON-TA DOS PÉS, EM SI-LÊN-CIO.',
  },
  latao: {
    key: 'latao',
    word: 'LATÃO',
    syllables: ['LA', 'TÃO'],
    icon: '🗑️',
    spoken: 'Latão',
    sentence: 'O LA-TÃO A-JU-DA A E-VI-TAR A LAN-TER-NA.',
  },
  carro: {
    key: 'carro',
    word: 'CARRO',
    syllables: ['CAR', 'RO'],
    icon: '🚗',
    spoken: 'Carro',
    sentence: 'A-BAI-XE A-TRÁS DO CAR-RO ES-TA-CI-O-NA-DO.',
  },
  escondido: {
    key: 'escondido',
    word: 'ESCONDIDO',
    syllables: ['ES', 'CON', 'DI', 'DO'],
    icon: '🛡️',
    spoken: 'Escondido!',
    sentence: 'MU-I-TO BEM! ES-CON-DI-DO, A LUZ NÃO TE VÊ.',
  },
  arbusto: {
    key: 'arbusto',
    word: 'ARBUSTO',
    syllables: ['AR', 'BUS', 'TO'],
    icon: '🌳',
    spoken: 'Arbusto',
    sentence: 'ES-TE AR-BUS-TO É UM Ó-TI-MO ES-CON-DE-RI-JO.',
  },
  lixeira: {
    key: 'lixeira',
    word: 'LIXEIRA',
    syllables: ['LI', 'XEI', 'RA'],
    icon: '🗑️',
    spoken: 'Lixeira',
    sentence: 'JO-GUE A PE-DRA PER-TO DA LI-XEI-RA DE ME-TAL.',
  },
  muro: {
    key: 'muro',
    word: 'MURO',
    syllables: ['MU', 'RO'],
    icon: '🧱',
    spoken: 'Muro',
    sentence: 'A-BAI-XE A-TRÁS DO MU-RO DE TI-JO-LO.',
  },
  arvore: {
    key: 'arvore',
    word: 'ÁRVORE',
    syllables: ['ÁR', 'VO', 'RE'],
    icon: '🌳',
    spoken: 'Árvore',
    sentence: 'FI-QUE A-TRÁS DA ÁR-VO-RE NA CAL-ÇA-DA.',
  },
  cao: {
    key: 'cao',
    word: 'CÃO',
    syllables: ['CÃO'],
    icon: '🐕',
    spoken: 'Cão',
    sentence: 'O CÃO OU-VE FO-LHAS SE-CAS E PO-ÇAS.',
  },
  chao: {
    key: 'chao',
    word: 'CHÃO',
    syllables: ['CHÃO'],
    icon: '🍂',
    spoken: 'Chão',
    sentence: 'O-LHE PA-RA O CHÃO AN-TES DE PI-SAR.',
  },
  calma: {
    key: 'calma',
    word: 'CALMA',
    syllables: ['CAL', 'MA'],
    icon: '😌',
    spoken: 'Calma',
    sentence: 'MAN-TE-NHA A CAL-MA E AN-DE DE-VA-GAR.',
  },
  osso: {
    key: 'osso',
    word: 'OSSO',
    syllables: ['OS', 'SO'],
    icon: '🦴',
    spoken: 'Osso',
    sentence: 'JO-GUE O OS-SO LON-GE PA-RA DIS-TRA-IR O CÃO.',
  },
  graveto: {
    key: 'graveto',
    word: 'GRAVETO',
    syllables: ['GRA', 'VE', 'TO'],
    icon: '🪵',
    spoken: 'Graveto',
    sentence: 'JO-GUE O GRA-VE-TO PA-RA O OU-TRO LA-DO.',
  },
  folhas: {
    key: 'folhas',
    word: 'FOLHAS',
    syllables: ['FO', 'LHAS'],
    icon: '🍂',
    spoken: 'Folhas',
    sentence: 'FO-LHAS SE-CAS FA-ZEM CREC! PU-LE OU VÁ EM SI-LÊN-CIO.',
  },
  poca: {
    key: 'poca',
    word: 'POÇA',
    syllables: ['PO', 'ÇA'],
    icon: '💧',
    spoken: 'Poça',
    sentence: 'PU-LE A PO-ÇA D’Á-GUA PA-RA NÃO FA-ZER SPLASH!',
  },
  cerca: {
    key: 'cerca',
    word: 'CERCA',
    syllables: ['CER', 'CA'],
    icon: '🪵',
    spoken: 'Cerca',
    sentence: 'A-PER-TE PU-LAR PA-RA A-TRA-VES-SAR A CER-CA.',
  },
  ladrao: {
    key: 'ladrao',
    word: 'LADRÃO',
    syllables: ['LA', 'DRÃO'],
    icon: '🕵️',
    spoken: 'Ladrão',
    sentence: 'DES-PIS-TE O LA-DRÃO SEM BRIN-CAR DE BRU-TA.',
  },
  alarme: {
    key: 'alarme',
    word: 'ALARME',
    syllables: ['A', 'LAR', 'ME'],
    icon: '🚨',
    spoken: 'Alarme!',
    sentence: 'COR-RER PER-TO DO CAR-RO DIS-PA-RA O A-LAR-ME!',
  },
};

const SYLLABLE_COLORS = ['#fbbf24', '#38bdf8', '#fde68a', '#4ade80'];

export function getWord(wordKey: string): LiteracyWord {
  return (
    LITERACY_WORDS[wordKey] ?? {
      key: wordKey,
      word: wordKey.toUpperCase(),
      syllables: [wordKey.toUpperCase()],
      icon: '📖',
      spoken: wordKey,
      sentence: wordKey.toUpperCase(),
    }
  );
}

/**
 * Renderiza uma palavra educativa com HTML seguro de acordo com o nível de leitura.
 */
export function renderWordHTML(
  wordKey: string,
  level: ReadingLevel,
  options?: { showIcon?: boolean; includeSentence?: boolean }
): string {
  const entry = getWord(wordKey);
  const showIcon = options?.showIcon ?? true;
  const includeSentence = options?.includeSentence ?? false;

  const iconHtml = showIcon ? `<span class="lit-icon" aria-hidden="true">${entry.icon}</span>` : '';

  if (level === 'pre') {
    const first = entry.word.slice(0, 1);
    const rest = entry.word.slice(1);
    return `${iconHtml}<span class="lit-pre"><strong class="lit-initial">${first}</strong><span class="lit-rest">${rest}</span></span>`;
  }

  if (level === 'syllables') {
    const sylHtml = entry.syllables
      .map((syl, idx) => {
        const color = SYLLABLE_COLORS[idx % SYLLABLE_COLORS.length];
        const sep = idx < entry.syllables.length - 1 ? '<span class="lit-dash">-</span>' : '';
        return `<span class="lit-syl" style="color:${color}">${syl}</span>${sep}`;
      })
      .join('');
    return `${iconHtml}<span class="lit-syllables">${sylHtml}</span>`;
  }

  // 'sentences'
  const extra = includeSentence
    ? `<span class="lit-sentence">${entry.sentence}</span>`
    : '';
  return `${iconHtml}<span class="lit-word-full">${entry.word}</span>${extra}`;
}

export function renderSyllableBadgeHTML(wordKey: string, level: ReadingLevel): string {
  return renderWordHTML(wordKey, level, { showIcon: false, includeSentence: false });
}

/**
 * Fala uma palavra ou frase em Português do Brasil usando Web Speech API.
 * Nunca lança erro caso o navegador não tenha suporte ou voz instalada.
 */
export function speakPtBR(text: string, enabled: boolean): void {
  if (!enabled) return;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = 0.92;
    utterance.pitch = 1.05;
    const voices = synth.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase() === 'pt-br') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (ptVoice) utterance.voice = ptVoice;
    synth.speak(utterance);
  } catch {
    // Fallback silencioso para ambientes sem síntese de voz.
  }
}

export function stopSpeech(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignorar erros em ambientes restritos.
  }
}
