// Voice notes -> text with OpenAI Whisper (optional).
// Test isiZulu / Sesotho / isiXhosa accuracy with real users before relying on it.
import { config } from './config.js';

export const canTranscribe = () => Boolean(config.openaiKey);

export async function transcribe(audioBuffer, contentType = 'audio/ogg') {
  const ext = contentType.includes('mpeg') ? 'mp3' : contentType.includes('mp4') ? 'm4a' : 'ogg';
  const form = new FormData();
  form.append('file', new Blob([audioBuffer], { type: contentType }), `voice.${ext}`);
  form.append('model', 'whisper-1');

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.openaiKey}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Transcription failed: ${res.status} ${await res.text()}`);
  const json = await res.json();
  return json.text || '';
}
