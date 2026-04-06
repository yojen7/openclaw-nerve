/**
 * Inworld TTS provider — high-quality TTS via Inworld TTS 1.5 Max/Mini.
 *
 * Supports audio markup: emotions ([happy], [sad], etc.), non-verbals
 * ([laugh], [sigh], etc.), SSML break tags, and emphasis (*word*).
 * Voice and model settings are read from `tts-config.json`.
 * @module
 */

import { config } from '../lib/config.js';
import { getTTSConfig } from '../lib/tts-config.js';

const INWORLD_TTS_URL = 'https://api.inworld.ai/tts/v1/voice';

export interface InworldTTSResult {
  ok: true;
  buf: Buffer;
}

export interface InworldTTSError {
  ok: false;
  status: number;
  message: string;
}

/**
 * Generate speech via Inworld TTS API.
 * Returns the audio buffer on success, or an error object.
 */
export async function synthesizeInworld(
  text: string,
  voice?: string,
  model?: string,
): Promise<InworldTTSResult | InworldTTSError> {
  if (!config.inworldApiKey) {
    return { ok: false, status: 500, message: 'Inworld API key not configured' };
  }

  const ttsConfig = getTTSConfig().inworld;
  const effectiveModel = model || ttsConfig.model;
  const effectiveVoice = voice || ttsConfig.voice;
  const temperature = parseFloat(ttsConfig.temperature) || 1.0;
  const talkingSpeed = parseFloat(ttsConfig.speed) || 1.0;

  const resp = await fetch(INWORLD_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${config.inworldApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      voiceId: effectiveVoice,
      modelId: effectiveModel,
      temperature,
      talkingSpeed,
      audioEncoding: 'MP3',
      sampleRateHertz: 44100,
    }),
  });

  if (!resp.ok) {
    const errBody = await resp.text();
    console.error('[tts:inworld] API error:', resp.status, errBody);
    return { ok: false, status: resp.status, message: errBody };
  }

  const json = await resp.json() as { audioContent: string };
  const buf = Buffer.from(json.audioContent, 'base64');
  return { ok: true, buf };
}
