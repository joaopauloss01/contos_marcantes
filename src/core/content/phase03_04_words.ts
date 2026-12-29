import type { LiteracyWord } from '../types';

/** Palavras novas das Fases 3 e 4 (somadas a LITERACY_WORDS em literacy.ts). */
export const PHASE_03_04_WORDS: Record<string, LiteracyWord> = {
  rua: { key: 'rua', word: 'RUA', syllables: ['RU', 'A'], icon: '🛣️', spoken: 'Rua', sentence: 'NÃO FI-QUE NO MEI-O DA RU-A.' },
  ajuda: { key: 'ajuda', word: 'AJUDA', syllables: ['A', 'JU', 'DA'], icon: '🆘', spoken: 'Ajuda', sentence: 'PE-ÇA A-JU-DA NA DE-LE-GA-CI-A.' },
  eco: { key: 'eco', word: 'ECO', syllables: ['E', 'CO'], icon: '🔁', spoken: 'Eco', sentence: 'O MU-RO FAZ E-CO.' },
  sirene: { key: 'sirene', word: 'SIRENE', syllables: ['SI', 'RE', 'NE'], icon: '🚨', spoken: 'Sirene', sentence: 'A SI-RE-NE ES-PAN-TA A VAN.' },
  alarme: { key: 'alarme', word: 'ALARME', syllables: ['A', 'LAR', 'ME'], icon: '🚨', spoken: 'Alarme', sentence: 'O A-LAR-ME FAZ BA-RU-LHO.' },
  imitar: { key: 'imitar', word: 'IMITAR', syllables: ['I', 'MI', 'TAR'], icon: '🗣️', spoken: 'Imitar', sentence: 'I-MI-TE O SOM DA SI-RE-NE.' },
  bater: { key: 'bater', word: 'BATER', syllables: ['BA', 'TER'], icon: '👊', spoken: 'Bater', sentence: 'BA-TA PA-RA FA-ZER BA-RU-LHO.' },
  assobiar: { key: 'assobiar', word: 'ASSOBIAR', syllables: ['AS', 'SO', 'BI', 'AR'], icon: '🎵', spoken: 'Assobiar', sentence: 'AS-SO-BI-E PA-RA CHA-MAR O LO-BO.' },
  lobo: { key: 'lobo', word: 'LOBO', syllables: ['LO', 'BO'], icon: '🐺', spoken: 'Lobo', sentence: 'O LO-BO ES-TÁ PER-TO DA PON-TE.' },
  mato: { key: 'mato', word: 'MATO', syllables: ['MA', 'TO'], icon: '🌿', spoken: 'Mato', sentence: 'ES-CON-DA-SE A-TRÁS DO MA-TO.' },
  ponte: { key: 'ponte', word: 'PONTE', syllables: ['PON', 'TE'], icon: '🌉', spoken: 'Ponte', sentence: 'A-TRA-VES-SE A PON-TE.' },
  sino: { key: 'sino', word: 'SINO', syllables: ['SI', 'NO'], icon: '🔔', spoken: 'Sino', sentence: 'BA-TA NO SI-NO DA BI-CI-CLE-TA.' },
  tronco: { key: 'tronco', word: 'TRONCO', syllables: ['TRON', 'CO'], icon: '🪵', spoken: 'Tronco', sentence: 'PU-LE O TRON-CO CA-Í-DO.' },
};
