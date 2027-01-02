#!/usr/bin/env node
/**
 * Gera automaticamente todos os arquivos .mp3 de voz natural em pt-BR
 * listados em src/core/voiceCatalog.ts usando a API REST Gemini TTS.
 *
 * Modos:
 *   GEMINI_RAW_API_KEY=... npm run voices:generate
 *   GEMINI_RAW_API_KEY=... node scripts/generate-voices.mjs --fallback-only
 *   GEMINI_RAW_API_KEY=... npm run voices:generate -- --force
 *
 * Suporta:
 * - Primário: Gemini 3.8 TTS (/v1beta/interactions) com vozes pt-BR estendidas.
 * - Fallback: gemini-3.1-flash-tts-preview / gemini-2.5-flash-preview-tts (:generateContent)
 *   com geração individual para diálogos e em lotes (até 6 palavras) + divisor de silêncio PCM
 *   para respeitar a cota diária do Free Tier.
 *
 * A chave NUNCA é impressa ou gravada em disco.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT_DIR, 'src/core/voiceCatalog.ts');
const OUT_DIR = path.join(ROOT_DIR, 'public/audio/pt-br');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');

const INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const GENERATE_CONTENT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const PRIMARY_DIALOGUE_MODEL = 'gemini-3.8-flash-tts';
const PRIMARY_WORD_MODEL = 'gemini-3.8-flash-lite-tts';
const FALLBACK_PRIMARY_MODEL = 'gemini-3.1-flash-tts-preview';
const FALLBACK_SECONDARY_MODEL = 'gemini-2.5-flash-preview-tts';

const REQUEST_GAP_MS = 1800;
const MIN_VALID_BYTES = 1500;
const WORD_BATCH_SIZE = 6;

const FORCE = process.argv.includes('--force');
const FALLBACK_ONLY = process.argv.includes('--fallback-only');

const SPEAKER_PROFILES_38 = {
  Pais: {
    voice: 'pt-br-storyteller-6',
    baseStyle:
      'Warm, cheerful Brazilian parent speaking affectionately to their young child in Brazilian Portuguese.',
  },
  'Léo/Lia': {
    voice: 'pt-br-concierge-4',
    baseStyle:
      'Expressive, bright, youthful Brazilian child (around 7 years old) speaking naturally in Brazilian Portuguese.',
  },
  'Policial Helena': {
    voice: 'pt-br-tutor-12',
    baseStyle:
      'Kind, reassuring Brazilian policewoman calmly welcoming a lost child in Brazilian Portuguese.',
  },
  Narrador: {
    voice: 'pt-br-storyteller-9',
    baseStyle:
      "Warm, gentle, encouraging Brazilian children's audiobook narrator speaking clearly in Brazilian Portuguese.",
  },
  Palavra: {
    voice: 'pt-br-tutor-12',
    baseStyle:
      'Kind, clear Brazilian literacy teacher pronouncing a single Portuguese word calmly and distinctly for a 6-year-old learning to read.',
  },
  'Vilão': {
    voice: 'pt-br-storyteller-6',
    baseStyle:
      'Playful, deep, theatrical cartoon villain speaking expressively in Brazilian Portuguese for a kid-friendly spooky adventure.',
  },
};

const FALLBACK_PREBUILT_VOICES = {
  Pais: 'Puck',
  'Léo/Lia': 'Leda',
  'Policial Helena': 'Kore',
  Narrador: 'Sulafat',
  Palavra: 'Aoede',
  'Vilão': 'Charon',
};

const SPEAKER_ROLE_PT = {
  Pais: 'pais carinhosos e animados falando com o filho pequeno',
  'Léo/Lia': 'criança brasileira de cerca de 7 anos, expressiva e corajosa',
  'Policial Helena': 'policial gentil e calma acolhendo uma criança que se perdeu',
  Narrador: 'narrador acolhedor de história infantil brasileira',
  Palavra: 'professora carinhosa ensinando uma criança a ler',
  'Vilão': 'vilão misterioso e teatral de desenho animado infantil',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadVoiceClips() {
  // O catálogo importa as falas das fases em src/core/content, então precisa de bundle.
  const bundled = esbuild.buildSync({
    entryPoints: [CATALOG_PATH],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
  });
  const tmpModule = path.join(os.tmpdir(), `voiceCatalog_${process.pid}_${Date.now()}.mjs`);
  fs.writeFileSync(tmpModule, bundled.outputFiles[0].text, 'utf8');
  try {
    const mod = await import(`file://${tmpModule}`);
    if (!mod.VOICE_CLIPS || typeof mod.VOICE_CLIPS !== 'object') {
      throw new Error('VOICE_CLIPS export não encontrado em src/core/voiceCatalog.ts');
    }
    return mod.VOICE_CLIPS;
  } finally {
    try {
      fs.unlinkSync(tmpModule);
    } catch {
      // ignorar
    }
  }
}

function updateManifest() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs
    .readdirSync(OUT_DIR)
    .filter((f) => f.endsWith('.mp3'))
    .filter((f) => {
      try {
        return fs.statSync(path.join(OUT_DIR, f)).size > MIN_VALID_BYTES;
      } catch {
        return false;
      }
    })
    .sort((a, b) => a.localeCompare(b));

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify({ available: files }, null, 2)}\n`, 'utf8');
  return files;
}

function extractAudioBase64Interactions(payload) {
  if (!payload || !Array.isArray(payload.steps)) return null;
  const modelSteps = payload.steps.filter((s) => s && s.type === 'model_output');
  for (let i = modelSteps.length - 1; i >= 0; i--) {
    const content = modelSteps[i].content;
    if (!Array.isArray(content)) continue;
    for (let j = content.length - 1; j >= 0; j--) {
      const item = content[j];
      if (item && item.type === 'audio' && typeof item.data === 'string' && item.data.length > 0) {
        return { data: item.data, mimeType: item.mime_type || 'audio/wav' };
      }
    }
  }
  return null;
}

async function callGemini38TTS({ apiKey, model, text, style, voice }) {
  const res = await fetch(INTERACTIONS_URL, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text,
              annotations: [{ type: 'speech_metadata', style }],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice }] },
    }),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    const snippet = bodyText.slice(0, 350).replace(/\s+/g, ' ');
    const err = new Error(`HTTP ${res.status} (${model}): ${snippet}`);
    err.status = res.status;
    err.body = bodyText;
    throw err;
  }

  const json = JSON.parse(bodyText);
  const audio = extractAudioBase64Interactions(json);
  if (!audio) {
    throw new Error(`Resposta sem bloco de áudio de ${model}`);
  }
  return { buffer: Buffer.from(audio.data, 'base64'), mimeType: audio.mimeType };
}

async function callGenerateContentTTS({ apiKey, model, promptText, voiceName }) {
  const url = `${GENERATE_CONTENT_BASE}/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    }),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    const snippet = bodyText.slice(0, 350).replace(/\s+/g, ' ');
    const err = new Error(`HTTP ${res.status} (${model}): ${snippet}`);
    err.status = res.status;
    err.body = bodyText;
    throw err;
  }

  const json = JSON.parse(bodyText);
  const cand = json?.candidates?.[0];
  const parts = cand?.content?.parts;
  if (!Array.isArray(parts)) {
    const reason = cand?.finishReason || 'NO_PARTS';
    throw new Error(`Resposta sem áudio de ${model} (finishReason=${reason})`);
  }

  for (const part of parts) {
    const inline = part?.inlineData || part?.inline_data;
    if (inline?.data) {
      return {
        buffer: Buffer.from(inline.data, 'base64'),
        mimeType: inline.mimeType || inline.mime_type || 'audio/l16; rate=24000; channels=1',
      };
    }
  }
  throw new Error(`Partes sem inlineData de áudio em ${model}`);
}

function isRiffWav(buf) {
  return (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46
  );
}

function parseSampleRate(mimeType) {
  const m = String(mimeType || '').match(/rate=(\d+)/i);
  const rate = m ? Number(m[1]) : 24000;
  return Number.isFinite(rate) && rate >= 8000 ? rate : 24000;
}

function stripWavToPcm(buf, defaultSampleRate = 24000) {
  if (!isRiffWav(buf)) {
    return { pcm: buf, sampleRate: defaultSampleRate };
  }
  let sampleRate = defaultSampleRate;
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    if (chunkId === 'fmt ' && dataStart + 8 <= buf.length) {
      sampleRate = buf.readUInt32LE(dataStart + 4) || defaultSampleRate;
    }
    if (chunkId === 'data') {
      const end = Math.min(buf.length, dataStart + chunkSize);
      return { pcm: buf.subarray(dataStart, end), sampleRate };
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }
  return { pcm: buf.subarray(44), sampleRate };
}

function transcodeAudioToMp3(buffer, mimeType, outMp3Path) {
  const riff = isRiffWav(buffer);
  const ext = riff ? 'wav' : 'pcm';
  const tmpIn = path.join(
    os.tmpdir(),
    `tts_${process.pid}_${Date.now()}_${Math.random().toString(16).slice(2)}.${ext}`
  );
  fs.writeFileSync(tmpIn, buffer);
  try {
    const args = riff
      ? ['-loglevel', 'error', '-y', '-i', tmpIn, '-ac', '1', '-ar', '24000', '-b:a', '64k', '-write_xing', '0', outMp3Path]
      : [
          '-loglevel', 'error',
          '-y',
          '-f', 's16le',
          '-ar', String(parseSampleRate(mimeType)),
          '-ac', '1',
          '-i', tmpIn,
          '-ac', '1',
          '-ar', '24000',
          '-b:a', '64k',
          '-write_xing', '0',
          outMp3Path,
        ];
    execFileSync('ffmpeg', args, { stdio: 'pipe' });
  } finally {
    try {
      fs.unlinkSync(tmpIn);
    } catch {
      // ignorar
    }
  }
}

/**
 * Divide áudio PCM Int16LE mono em exatamente `expectedCount` segmentos de fala
 * varrendo pares (limiar RMS, silêncio mínimo) com padding suave.
 */
function splitPcmIntoSegments(pcmBuf, sampleRate, expectedCount) {
  const totalSamples = Math.floor(pcmBuf.length / 2);
  const frameSamples = Math.round(sampleRate * 0.02); // 20ms
  const totalFrames = Math.floor(totalSamples / frameSamples);
  if (totalFrames < expectedCount * 10) return null;

  const rmsValues = new Float64Array(totalFrames);
  let maxRms = 0;
  for (let f = 0; f < totalFrames; f++) {
    let sumSq = 0;
    const base = f * frameSamples;
    for (let s = 0; s < frameSamples; s++) {
      const v = pcmBuf.readInt16LE((base + s) * 2);
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / frameSamples);
    rmsValues[f] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  const rmsThresholds = [320, 450, 220, 600, 150, 800, 1000, 1200];
  const minSilenceMsList = [850, 700, 600, 500, 420, 350, 280, 220, 180];
  const minIslandFrames = 6; // 120ms

  for (const threshold of rmsThresholds) {
    for (const minSilMs of minSilenceMsList) {
      const minSilenceFrames = Math.round(minSilMs / 20);
      const speech = new Uint8Array(totalFrames);
      for (let f = 0; f < totalFrames; f++) {
        speech[f] = rmsValues[f] >= threshold ? 1 : 0;
      }

      // Mesclar lacunas menores que minSilenceFrames
      let i = 0;
      while (i < totalFrames) {
        if (speech[i] === 0) {
          let j = i;
          while (j < totalFrames && speech[j] === 0) j++;
          if (i > 0 && j < totalFrames && j - i < minSilenceFrames) {
            for (let k = i; k < j; k++) speech[k] = 1;
          }
          i = j;
        } else {
          i++;
        }
      }

      // Extrair ilhas de fala
      const islands = [];
      i = 0;
      while (i < totalFrames) {
        if (speech[i] === 1) {
          let j = i;
          while (j < totalFrames && speech[j] === 1) j++;
          if (j - i >= minIslandFrames) {
            islands.push({ startFrame: i, endFrame: j });
          }
          i = j;
        } else {
          i++;
        }
      }

      if (islands.length !== expectedCount) continue;

      const durationsValid = islands.every((isl) => {
        const durSec = ((isl.endFrame - isl.startFrame) * frameSamples) / sampleRate;
        return durSec >= 0.2 && durSec <= 2.8;
      });
      if (!durationsValid) continue;

      // Padding de 90ms antes e 130ms depois, limitado ao ponto médio dos vizinhos
      const padBefore = Math.round(sampleRate * 0.09);
      const padAfter = Math.round(sampleRate * 0.13);
      const segments = [];

      for (let idx = 0; idx < islands.length; idx++) {
        const curStart = islands[idx].startFrame * frameSamples;
        const curEnd = islands[idx].endFrame * frameSamples;
        const prevEnd = idx > 0 ? islands[idx - 1].endFrame * frameSamples : 0;
        const nextStart =
          idx < islands.length - 1 ? islands[idx + 1].startFrame * frameSamples : totalSamples;

        const minStart = idx > 0 ? Math.floor((prevEnd + curStart) / 2) : 0;
        const maxEnd = idx < islands.length - 1 ? Math.ceil((curEnd + nextStart) / 2) : totalSamples;

        const sStart = Math.max(minStart, curStart - padBefore);
        const sEnd = Math.min(maxEnd, curEnd + padAfter);
        segments.push(pcmBuf.subarray(sStart * 2, sEnd * 2));
      }

      return { segments, threshold, minSilMs, maxRms: Math.round(maxRms) };
    }
  }

  return null;
}

function isDailyQuotaError(err) {
  const status = err?.status || 0;
  return (
    status === 429 &&
    /quota|daily|per day|rpd|exceeded.*day/i.test(String(err?.body || err?.message || ''))
  );
}

async function callWithRetry(fn, label, model, quotaExhausted) {
  const backoffs = [6000, 12000, 20000];
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (isDailyQuotaError(err)) {
        console.warn(`  [quota] ${model} atingiu cota diária.`);
        quotaExhausted.add(model);
        throw err;
      }
      const status = err?.status || 0;
      if ((status === 429 || status === 503) && attempt < backoffs.length) {
        const waitMs = backoffs[attempt];
        console.warn(`  [retry] ${label} (${model}) HTTP ${status}, aguardando ${waitMs / 1000}s...`);
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }
}

async function generateSingleDialogueFallback(apiKey, clip, quotaExhausted) {
  const voiceName = FALLBACK_PREBUILT_VOICES[clip.speaker] || 'Sulafat';
  const rolePt = SPEAKER_ROLE_PT[clip.speaker] || clip.speaker;
  const promptText = `Fale em português do Brasil, de forma natural e expressiva para crianças (${rolePt} — ${clip.tone}). Leia exatamente esta fala sem acrescentar nada:\n\n${clip.text}`;

  const models = [FALLBACK_PRIMARY_MODEL, FALLBACK_SECONDARY_MODEL].filter(
    (m) => !quotaExhausted.has(m)
  );
  if (models.length === 0) {
    throw new Error('Cota esgotada em todos os modelos de fallback.');
  }

  let lastErr = null;
  for (const model of models) {
    try {
      const res = await callWithRetry(
        () => callGenerateContentTTS({ apiKey, model, promptText, voiceName }),
        clip.id,
        model,
        quotaExhausted
      );
      return { ...res, modelUsed: model };
    } catch (err) {
      lastErr = err;
      console.warn(`  [fallback] Falha em ${model} para ${clip.id}: ${err.message.slice(0, 140)}`);
    }
  }
  throw lastErr || new Error(`Falha ao gerar diálogo ${clip.id}`);
}

async function generateWordBatchFallback(apiKey, batch, batchIdx, totalBatches, quotaExhausted) {
  const voiceName = FALLBACK_PREBUILT_VOICES.Palavra;
  const label = `batch-${batchIdx + 1}/${totalBatches} (${batch.map((c) => c.text).join(', ')})`;

  const attempts = [
    { model: FALLBACK_PRIMARY_MODEL, sep: '\n[long pause]\n' },
    { model: FALLBACK_PRIMARY_MODEL, sep: '\n\n...\n\n[long pause]\n\n' },
    { model: FALLBACK_SECONDARY_MODEL, sep: '\n...\n\n' },
  ];

  let lastErr = null;
  for (const { model, sep } of attempts) {
    if (quotaExhausted.has(model)) continue;
    const promptText =
      'Fale em português do Brasil, como uma professora carinhosa ensinando crianças a ler. ' +
      'Pronuncie APENAS as palavras abaixo, uma por uma, bem devagar e claramente, sem numeração e sem comentários extras, ' +
      'fazendo uma pausa longa de silêncio completo entre cada palavra:\n\n' +
      batch.map((c) => c.text).join(sep);

    try {
      const { buffer, mimeType } = await callWithRetry(
        () => callGenerateContentTTS({ apiKey, model, promptText, voiceName }),
        label,
        model,
        quotaExhausted
      );

      const { pcm, sampleRate } = stripWavToPcm(buffer, parseSampleRate(mimeType));
      const split = splitPcmIntoSegments(pcm, sampleRate, batch.length);
      if (!split) {
        const durTotal = (pcm.length / 2 / sampleRate).toFixed(2);
        console.warn(
          `  [split] Não conseguiu dividir ${label} em ${batch.length} ilhas exatas (duração=${durTotal}s, model=${model}).`
        );
        lastErr = new Error(`Split falhou para ${label} (${durTotal}s)`);
        await sleep(REQUEST_GAP_MS);
        continue;
      }

      console.log(
        `  [split] ${label} dividido com sucesso (${model}, thr=${split.threshold}, sil=${split.minSilMs}ms, maxRms=${split.maxRms})`
      );

      for (let i = 0; i < batch.length; i++) {
        const clip = batch[i];
        const outPath = path.join(OUT_DIR, clip.filename);
        transcodeAudioToMp3(
          split.segments[i],
          `audio/l16; rate=${sampleRate}; channels=1`,
          outPath
        );
        const size = fs.statSync(outPath).size;
        if (size <= MIN_VALID_BYTES) {
          throw new Error(`MP3 dividido muito pequeno para ${clip.filename} (${size} bytes)`);
        }
        console.log(`    -> ${clip.filename} OK (${size} bytes)`);
      }
      return model;
    } catch (err) {
      lastErr = err;
      console.warn(`  [batch-err] ${label} (${model}): ${err.message.slice(0, 160)}`);
    }
  }

  throw lastErr || new Error(`Falha ao gerar/dividir ${label}`);
}

async function generateWith38(apiKey, clips, quotaExhausted) {
  let generated = 0;
  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    const outPath = path.join(OUT_DIR, clip.filename);
    const isWord = clip.speaker === 'Palavra';
    const preferred = isWord ? PRIMARY_WORD_MODEL : PRIMARY_DIALOGUE_MODEL;
    const fallback = isWord ? PRIMARY_DIALOGUE_MODEL : PRIMARY_WORD_MODEL;
    const profile = SPEAKER_PROFILES_38[clip.speaker];
    const style = clip.tone ? `${profile.baseStyle} Direction: ${clip.tone}` : profile.baseStyle;

    const candidates = [preferred, fallback].filter((m) => !quotaExhausted.has(m));
    if (candidates.length === 0) break;

    let ok = false;
    for (const model of candidates) {
      try {
        const { buffer, mimeType } = await callWithRetry(
          () => callGemini38TTS({ apiKey, model, text: clip.text, style, voice: profile.voice }),
          clip.id,
          model,
          quotaExhausted
        );
        transcodeAudioToMp3(buffer, mimeType, outPath);
        const size = fs.statSync(outPath).size;
        if (size <= MIN_VALID_BYTES) throw new Error(`MP3 muito pequeno (${size} bytes)`);
        console.log(`[3.8] ${clip.filename} — OK (${model}, ${size} bytes)`);
        generated++;
        ok = true;
        break;
      } catch (err) {
        if (isDailyQuotaError(err)) continue;
        console.error(`[3.8] ${clip.filename} — ERRO: ${err.message}`);
        break;
      }
    }
    if (!ok && quotaExhausted.has(PRIMARY_DIALOGUE_MODEL) && quotaExhausted.has(PRIMARY_WORD_MODEL)) {
      console.warn('Cota 3.8 esgotada; seguindo para fallback generateContent...');
      break;
    }
    await sleep(REQUEST_GAP_MS);
  }
  return generated;
}

async function main() {
  const apiKey = (process.env.GEMINI_RAW_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.error('Erro: defina GEMINI_RAW_API_KEY (ou GEMINI_API_KEY) no ambiente antes de rodar.');
    process.exit(1);
  }

  const clipsMap = await loadVoiceClips();
  const allClips = Object.values(clipsMap);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const needsGeneration = () =>
    allClips.filter((clip) => {
      const p = path.join(OUT_DIR, clip.filename);
      if (FORCE) return true;
      return !fs.existsSync(p) || fs.statSync(p).size <= MIN_VALID_BYTES;
    });

  let pending = needsGeneration();
  console.log(`Catálogo: ${allClips.length} clipes | Pendentes: ${pending.length}`);
  if (pending.length === 0) {
    const available = updateManifest();
    console.log(`Nada a gerar! manifest.json atualizado com ${available.length} arquivos.`);
    return;
  }

  const quotaExhausted = new Set();
  let generated = 0;
  let failed = 0;

  if (!FALLBACK_ONLY) {
    generated += await generateWith38(apiKey, pending, quotaExhausted);
    updateManifest();
    pending = FORCE ? [] : needsGeneration();
  }

  if (pending.length > 0) {
    const pendingDialogues = pending.filter((c) => c.speaker !== 'Palavra');
    const pendingWords = pending.filter((c) => c.speaker === 'Palavra');
    console.log(
      `Fallback generateContent: ${pendingDialogues.length} diálogos + ${pendingWords.length} palavras (lotes de até ${WORD_BATCH_SIZE}).`
    );

    // 1) Diálogos individuais
    for (let i = 0; i < pendingDialogues.length; i++) {
      const clip = pendingDialogues[i];
      const outPath = path.join(OUT_DIR, clip.filename);
      try {
        const { buffer, mimeType, modelUsed } = await generateSingleDialogueFallback(
          apiKey,
          clip,
          quotaExhausted
        );
        transcodeAudioToMp3(buffer, mimeType, outPath);
        const size = fs.statSync(outPath).size;
        if (size <= MIN_VALID_BYTES) {
          throw new Error(`MP3 muito pequeno (${size} bytes)`);
        }
        console.log(
          `[D ${i + 1}/${pendingDialogues.length}] ${clip.filename} — OK (${modelUsed}, ${size} bytes)`
        );
        generated++;
        updateManifest();
      } catch (err) {
        console.error(`[D ${i + 1}/${pendingDialogues.length}] ${clip.filename} — ERRO: ${err.message}`);
        failed++;
      }
      await sleep(REQUEST_GAP_MS);
    }

    // 2) Palavras em lotes de até 6
    const batches = [];
    for (let i = 0; i < pendingWords.length; i += WORD_BATCH_SIZE) {
      batches.push(pendingWords.slice(i, i + WORD_BATCH_SIZE));
    }

    for (let b = 0; b < batches.length; b++) {
      const batch = batches[b];
      try {
        await generateWordBatchFallback(apiKey, batch, b, batches.length, quotaExhausted);
        generated += batch.length;
        updateManifest();
      } catch (err) {
        console.error(`[W batch ${b + 1}/${batches.length}] ERRO: ${err.message}`);
        failed += batch.length;
      }
      if (b < batches.length - 1) {
        await sleep(REQUEST_GAP_MS);
      }
    }
  }

  const available = updateManifest();
  console.log(`\nResumo final: gerados=${generated}, falhas=${failed}, total_manifest=${available.length}`);
  if (failed > 0 || available.length < allClips.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Erro fatal:', err.message);
  process.exit(1);
});
