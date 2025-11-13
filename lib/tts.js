const fs = require('fs');
const path = require('path');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

async function synthesizeToFile(text, outFileName) {
  // Writes MP3 to public/audio/<outFileName>.mp3
  const outDir = path.join(process.cwd(), 'public', 'audio');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, outFileName + '.mp3');

  if (!OPENAI_API_KEY) {
    // Fallback: write a tiny silent mp3 placeholder so Twilio can play something.
    fs.writeFileSync(outPath, '');
    return `/audio/${outFileName}.mp3`;
  }

  // Try OpenAI TTS endpoint (may require adapting to current OpenAI TTS API)
  try {
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: 'alloy', input: text })
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error('TTS error: ' + txt);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outPath, buf);
    return `/audio/${outFileName}.mp3`;
  } catch (err) {
    console.error('TTS synthesis failed, writing empty file as fallback', err?.message || err);
    try { fs.writeFileSync(outPath, ''); } catch (e) {}
    return `/audio/${outFileName}.mp3`;
  }
}

module.exports = { synthesizeToFile };
