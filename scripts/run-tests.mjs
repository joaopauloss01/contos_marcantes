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
      import { computeFearLevel } from './src/core/fear.ts';
      import {
        CAMERA_PITCH_MIN,
        CAMERA_PITCH_MAX,
        clampCameraPitch,
        normalizeAngle,
        screenInputToWorldMove,
      } from './src/core/cameraMath.ts';
      import { COACH_TIPS, pickNarratorCoachTip } from './src/core/narratorCoach.ts';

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

      test('computeFearLevel scales with proximity, chase, cover, and night prologue', () => {
        const baseOpts = { hiddenInCover: false, inHideout: false, isNightPrologue: false };
        const calm = computeFearLevel({ x: 0, z: 0 }, [], baseOpts);
        assert.equal(calm.fearLevel, 0);
        assert.equal(calm.heartbeatBpm, 62);
        assert.equal(calm.chased, false);

        const prologue = computeFearLevel({ x: 0, z: 0 }, [], { ...baseOpts, isNightPrologue: true });
        assert.ok(prologue.fearLevel >= 0.24, 'night prologue floor');

        const mkEnemy = (overrides = {}) => ({
          x: 0,
          z: 30,
          state: 'patrol',
          alertProgress: 0,
          visionRange: 8,
          hearingRadius: 7,
          listening: false,
          distractedByTreat: false,
          ...overrides,
        });

        const far = computeFearLevel({ x: 0, z: 0 }, [mkEnemy({ z: 30 })], baseOpts);
        assert.equal(far.fearLevel, 0);

        const close = computeFearLevel({ x: 0, z: 0 }, [mkEnemy({ z: 2.5 })], baseOpts);
        assert.ok(close.fearLevel > 0.35, 'close patrol should raise fear');
        assert.ok(close.heartbeatBpm > 90, 'close patrol should raise BPM');

        const inCover = computeFearLevel({ x: 0, z: 0 }, [mkEnemy({ z: 2.5 })], {
          ...baseOpts,
          hiddenInCover: true,
        });
        const inHideout = computeFearLevel({ x: 0, z: 0 }, [mkEnemy({ z: 2.5 })], {
          ...baseOpts,
          inHideout: true,
        });
        assert.ok(inCover.fearLevel < close.fearLevel, 'cover should dampen fear when not chased');
        assert.ok(inHideout.fearLevel < inCover.fearLevel, 'hideout should dampen fear more than cover');

        const chasing = computeFearLevel({ x: 0, z: 0 }, [mkEnemy({ z: 3, state: 'chase' })], baseOpts);
        assert.equal(chasing.chased, true);
        assert.ok(chasing.fearLevel >= 0.78, 'chase fear floor');
        assert.ok(chasing.heartbeatBpm >= 135, 'chase BPM');

        const chasingHideout = computeFearLevel(
          { x: 0, z: 0 },
          [mkEnemy({ z: 3, state: 'chase' })],
          { ...baseOpts, inHideout: true }
        );
        assert.equal(chasingHideout.fearLevel, chasing.fearLevel, 'hideout must not dampen during chase');

        for (const ignored of [
          mkEnemy({ z: 1, state: 'flee' }),
          mkEnemy({ z: 1, state: 'rest' }),
          mkEnemy({ z: 1, distractedByTreat: true }),
        ]) {
          const r = computeFearLevel({ x: 0, z: 0 }, [ignored], baseOpts);
          assert.equal(r.fearLevel, 0, 'ignored enemy should contribute zero fear');
        }
      });

      test('screenInputToWorldMove, clampCameraPitch, and normalizeAngle match camera basis', () => {
        const approx = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, a + ' !≈ ' + b);

        // yaw = 0 (olhando -Z)
        let v = screenInputToWorldMove(0, -1, 0);
        approx(v.x, 0);
        approx(v.z, -1);
        v = screenInputToWorldMove(1, 0, 0);
        approx(v.x, 1);
        approx(v.z, 0);

        // yaw = +PI/2 (olhando -X)
        v = screenInputToWorldMove(0, -1, Math.PI / 2);
        approx(v.x, -1);
        approx(v.z, 0);
        v = screenInputToWorldMove(1, 0, Math.PI / 2);
        approx(v.x, 0);
        approx(v.z, -1);

        // yaw = -PI/2 (olhando +X)
        v = screenInputToWorldMove(0, -1, -Math.PI / 2);
        approx(v.x, 1);
        approx(v.z, 0);

        // yaw = PI (olhando +Z)
        v = screenInputToWorldMove(0, -1, Math.PI);
        approx(v.x, 0);
        approx(v.z, 1);

        // diagonal normalizada
        const diag = screenInputToWorldMove(1, -1, 0.7);
        assert.ok(Math.hypot(diag.x, diag.z) <= 1 + 1e-9, 'diagonal magnitude <= 1');

        assert.equal(clampCameraPitch(-2), CAMERA_PITCH_MIN);
        assert.equal(clampCameraPitch(2), CAMERA_PITCH_MAX);
        const normA = normalizeAngle(3 * Math.PI);
        assert.ok(normA >= -Math.PI && normA <= Math.PI, 'normalized angle in [-PI, PI]');
      });

      test('pickNarratorCoachTip respects prologue, priorities, deduplication, and manual requests', () => {
        const mkCtx = (overrides = {}) => ({
          levelId: 'phase01',
          isPrologue: false,
          elapsedTime: 5,
          idleTimer: 0,
          fearLevel: 0.2,
          chased: false,
          hiddenInCover: false,
          inHideout: false,
          nearestEnemyDist: 10,
          heldItem: null,
          heldItemDuration: 0,
          exitOpen: false,
          hasNearHitTarget: false,
          hasHitSkill: false,
          hasRotatedCamera: true,
          caughtCount: 0,
          recentDistraction: false,
          usedTipIds: new Set(),
          manualRequest: false,
          ...overrides,
        });

        assert.equal(pickNarratorCoachTip(mkCtx({ isPrologue: true })), null);
        assert.ok(pickNarratorCoachTip(mkCtx({ isPrologue: true, manualRequest: true })) !== null);

        assert.equal(pickNarratorCoachTip(mkCtx({ chased: true }))?.clipId, COACH_TIPS.stayCalm.clipId);
        assert.equal(pickNarratorCoachTip(mkCtx({ fearLevel: 0.85 }))?.clipId, COACH_TIPS.stayCalm.clipId);

        assert.equal(
          pickNarratorCoachTip(mkCtx({ heldItem: 'stone', heldItemDuration: 8 }))?.clipId,
          COACH_TIPS.throwItem.clipId
        );
        assert.equal(
          pickNarratorCoachTip(mkCtx({ hasHitSkill: true, hasNearHitTarget: true, idleTimer: 4 }))?.clipId,
          COACH_TIPS.tapHit.clipId
        );

        assert.equal(
          pickNarratorCoachTip(mkCtx({ recentDistraction: true }))?.clipId,
          COACH_TIPS.distracted.clipId
        );
        assert.equal(
          pickNarratorCoachTip(mkCtx({ recentDistraction: true, usedTipIds: new Set(['coach_distracted']) })),
          null
        );

        assert.equal(
          pickNarratorCoachTip(mkCtx({ hiddenInCover: true, nearestEnemyDist: 4 }))?.clipId,
          COACH_TIPS.goodHide.clipId
        );
        assert.equal(
          pickNarratorCoachTip(
            mkCtx({ hiddenInCover: true, nearestEnemyDist: 4, usedTipIds: new Set(['coach_good_hide']) })
          ),
          null
        );

        assert.equal(
          pickNarratorCoachTip(mkCtx({ exitOpen: true, idleTimer: 9 }))?.clipId,
          COACH_TIPS.goExit.clipId
        );
        assert.equal(
          pickNarratorCoachTip(mkCtx({ hasRotatedCamera: false, elapsedTime: 16 }))?.clipId,
          COACH_TIPS.cameraTip.clipId
        );
        assert.equal(
          pickNarratorCoachTip(
            mkCtx({ hasRotatedCamera: false, elapsedTime: 16, usedTipIds: new Set(['coach_camera_tip']) })
          ),
          null
        );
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
