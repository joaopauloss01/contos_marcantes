import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const bundle = buildSync({
  stdin: {
    contents: `
      import assert from 'node:assert/strict';
      import { PHASES, getNextPhase } from './src/core/levels/index.ts';
      import {
        DIFFICULTY_ORDER,
        applyDifficultyToLevel,
        pickBestDifficulty,
      } from './src/core/difficulty.ts';
      import {
        hasLineOfSight,
        isPointInVisionCone,
        resolveCircleRectCollisions,
      } from './src/core/physics2d.ts';
      import { LITERACY_WORDS } from './src/core/literacy.ts';

      const isThrowable = (k) => k === 'stone' || k === 'bone' || k === 'stick' || k === 'can';
      const norm = (s) => s.replace(/[\\s-]/g, '').toUpperCase();

      let passed = 0;
      const test = (name, fn) => {
        fn();
        passed++;
        console.log('✓', name);
      };

      test('11 phases sequence and exitNeeds consistency across 4 difficulties', () => {
        assert.equal(PHASES.length, 11);
        for (let i = 0; i < PHASES.length; i++) {
          const p = PHASES[i];
          assert.equal(p.number, i + 1, 'sequential phase number');
          const next = getNextPhase(p);
          if (i < PHASES.length - 1) assert.equal(next?.id, PHASES[i + 1].id);
          else assert.equal(next, null);

          assert.ok(p.diaryEntry, p.id + ' must have diaryEntry');
          assert.ok(LITERACY_WORDS[p.introBannerWordKey], p.id + ' introBannerWordKey missing: ' + p.introBannerWordKey);
          for (const wk of p.diaryEntry.wordKeys) {
            assert.ok(LITERACY_WORDS[wk], p.id + ' diary word missing: ' + wk);
          }

          const basePickups = p.interactables.filter((x) => isThrowable(x.kind)).length;
          for (const diff of DIFFICULTY_ORDER) {
            const scaled = applyDifficultyToLevel(p, diff);
            const scaledPickups = scaled.interactables.filter((x) => isThrowable(x.kind)).length;
            if (basePickups >= 2) {
              assert.ok(scaledPickups >= 2, p.id + ' ' + diff + ' dropped below 2 throwables');
            }
            if (p.exitNeeds) {
              const ids = new Set(scaled.interactables.map((x) => x.id));
              for (const needId of p.exitNeeds) {
                assert.ok(ids.has(needId), p.id + ' ' + diff + ' lost exitNeed ' + needId);
              }
            }
          }
        }
      });

      test('360-degree vision preserved for crows (Phase 10) and UFO (Phase 11) in all difficulties', () => {
        const p10 = PHASES.find((p) => p.id === 'phase10');
        const p11 = PHASES.find((p) => p.id === 'phase11');
        assert.ok(p10 && p11);

        for (const diff of DIFFICULTY_ORDER) {
          const s10 = applyDifficultyToLevel(p10, diff);
          const s11 = applyDifficultyToLevel(p11, diff);
          const crows = s10.enemies.filter((e) => e.kind === 'crow');
          const ufo = s11.enemies.find((e) => e.kind === 'ufo');
          assert.equal(crows.length, 2);
          assert.ok(ufo);

          for (const e of [...crows, ufo]) {
            assert.equal(e.visionHalfAngleRad, Math.PI, e.id + ' ' + diff + ' should keep Math.PI vision');
            const dist = e.visionRange * 0.7;
            // frente (+Z), lateral (+X), lateral (-X), costas (-Z)
            assert.equal(isPointInVisionCone({ x: 0, z: 0 }, 0, e.visionHalfAngleRad, e.visionRange, { x: 0, z: dist }), true);
            assert.equal(isPointInVisionCone({ x: 0, z: 0 }, 0, e.visionHalfAngleRad, e.visionRange, { x: dist, z: 0 }), true);
            assert.equal(isPointInVisionCone({ x: 0, z: 0 }, 0, e.visionHalfAngleRad, e.visionRange, { x: -dist, z: 0 }), true);
            assert.equal(isPointInVisionCone({ x: 0, z: 0 }, 0, e.visionHalfAngleRad, e.visionRange, { x: 0, z: -dist }), true);
            // fora do alcance
            assert.equal(isPointInVisionCone({ x: 0, z: 0 }, 0, e.visionHalfAngleRad, e.visionRange, { x: 0, z: e.visionRange + 0.5 }), false);
          }
        }
      });

      test('directional enemies stay clamped to 1.05 rad max half-angle', () => {
        const p01 = PHASES.find((p) => p.id === 'phase01');
        const sMaster = applyDifficultyToLevel(p01, 'master');
        for (const e of sMaster.enemies) {
          assert.ok(e.visionHalfAngleRad <= 1.05, e.id + ' exceeded 1.05 rad');
        }
      });

      test('pickBestDifficulty preserves higher medal when replaying easier difficulty', () => {
        assert.equal(pickBestDifficulty(undefined, 'easy'), 'easy');
        assert.equal(pickBestDifficulty('master', 'easy'), 'master');
        assert.equal(pickBestDifficulty('normal', 'hard'), 'hard');
        assert.equal(pickBestDifficulty('hard', 'normal'), 'hard');
      });

      test('fence collision blocks walking and allows jumping over', () => {
        const fence = {
          id: 'fence-1',
          kind: 'fence',
          x: 0,
          z: 0,
          w: 6,
          d: 0.4,
          height: 1.0,
          blocksVision: false,
          lowCover: false,
          jumpable: true,
        };
        const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
        const walkPos = resolveCircleRectCollisions({ x: 0, z: 0.1 }, 0.42, [fence], bounds, false, false);
        assert.ok(Math.abs(walkPos.z) >= 0.4, 'walking must be pushed out of jumpable fence');

        const jumpPos = resolveCircleRectCollisions({ x: 0, z: 0.1 }, 0.42, [fence], bounds, true, false);
        assert.equal(jumpPos.z, 0.1, 'jumping must pass over jumpable fence');
      });

      test('line of sight blocked when crouching behind lowCover and open when standing', () => {
        const car = {
          id: 'car-1',
          kind: 'car',
          x: 0,
          z: 0,
          w: 2.2,
          d: 4.0,
          height: 1.4,
          blocksVision: true,
          lowCover: true,
        };
        assert.equal(hasLineOfSight({ x: 0, z: -5 }, { x: 0, z: 5 }, [car], true), false);
        assert.equal(hasLineOfSight({ x: 0, z: -5 }, { x: 0, z: 5 }, [car], false), true);
      });

      test('literacy syllables join to exact word spelling', () => {
        for (const [key, entry] of Object.entries(LITERACY_WORDS)) {
          const joined = norm(entry.syllables.join(''));
          const word = norm(entry.word);
          assert.equal(joined, word, 'syllables mismatch for ' + key + ': ' + joined + ' !== ' + word);
        }
      });

      console.log('\\nALL ' + passed + ' UNIT TESTS PASSED');
    `,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
});

const fn = new Function('require', 'module', 'exports', bundle.outputFiles[0].text);
const mod = { exports: {} };
fn(require, mod, mod.exports);
