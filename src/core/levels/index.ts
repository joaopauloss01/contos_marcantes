import type { LevelDef, LevelId } from '../types';
import { PHASE_01_THIEVES } from './phase01_thieves';
import { PHASE_02_MAD_DOG } from './phase02_mad_dog';
import { PHASE_03_KIDNAPPERS } from './phase03_kidnappers';
import { PHASE_04_WOLF } from './phase04_wolf';
import { PHASE_05_RAT } from './phase05_giant_rat';
import { PHASE_06_SACK_MAN } from './phase06_sack_man';
import { PHASE_07_CHUPACABRA } from './phase07_chupacabra';
import { PHASE_08_WAREHOUSE } from './phase08_warehouse';
import { PHASE_09_BLOB } from './phase09_blob';
import { PHASE_10_WIZARD } from './phase10_wizard';
import { PHASE_11_UFO } from './phase11_ufo';
import { PROLOGUE_LEVEL } from './prologue';

/**
 * Registro único das fases, em qualquer ordem. Para incluir uma fase nova:
 *   1. acrescente o id em `LevelId` (types.ts);
 *   2. importe a fase e acrescente uma linha aqui.
 * Tela inicial, Diário de Coragem e botão "Próxima fase" se ajustam sozinhos pelo `number`.
 */
export const LEVELS: Record<LevelId, LevelDef> = {
  prologue: PROLOGUE_LEVEL,
  phase01: PHASE_01_THIEVES,
  phase02: PHASE_02_MAD_DOG,
  phase03: PHASE_03_KIDNAPPERS,
  phase04: PHASE_04_WOLF,
  phase05: PHASE_05_RAT,
  phase06: PHASE_06_SACK_MAN,
  phase07: PHASE_07_CHUPACABRA,
  phase08: PHASE_08_WAREHOUSE,
  phase09: PHASE_09_BLOB,
  phase10: PHASE_10_WIZARD,
  phase11: PHASE_11_UFO,
};

/** Fases jogáveis (sem o prólogo), em ordem de número. */
export const PHASES: LevelDef[] = Object.values(LEVELS)
  .filter((l) => l.number > 0)
  .sort((a, b) => a.number - b.number);

/** Próxima fase já disponível no jogo (pula números que ainda não existem). */
export function getNextPhase(current: LevelDef): LevelDef | null {
  if (current.nextLevelId) return LEVELS[current.nextLevelId];
  return PHASES.find((l) => l.number > current.number) ?? null;
}
