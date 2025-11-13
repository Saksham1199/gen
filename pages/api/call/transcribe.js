// This endpoint receives Twilio's Gather result. Twilio sends SpeechResult when speech is recognized.
const { getAnswer } = require('../../../lib/ai');
const { synthesizeToFile } = require('../../../lib/tts');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

export default async function handler(req, res) {
  const body = req.body;
  const speech = body.SpeechResult || body.TranscriptionText || (body.RecordingUrl ? 'RECORDING' : null);
  const from = body.From || null;
  console.log('Transcribe webhook received, speech:', speech);

  if (!speech) {
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="hi-IN">Maaf kijiye, aapka jawaab samajh nahi aaya.</Say>
  <Hangup/>
</Response>`;
    res.setHeader('Content-Type', 'application/xml');
    return res.status(200).send(twiml);
  }

  try {
    const { answer } = await getAnswer(speech, body.SpeechLanguage || 'hi');

    // Persist user and call
    let user = null;
    if (from) {
      user = await prisma.user.findUnique({ where: { phone: from } });
      if (!user) {
        user = await prisma.user.create({ data: { phone: from } });
      }
    }

    const call = await prisma.call.create({ data: { userId: user?.id, transcript: speech, answer } });

    // Synthesize TTS to an MP3 file and expose under /public/audio
    const filename = `answer-${call.id}`;
    const audioPath = await synthesizeToFile(answer, filename);

    // Build absolute URL for Twilio to fetch. For local dev use ngrok and set NEXT_PUBLIC_BASE_URL
    const base = (process.env.NEXT_PUBLIC_BASE_URL) ? process.env.NEXT_PUBLIC_BASE_URL.replace(/\/$/, '') : `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}`;
    const audioUrl = `${base}${audioPath}`;

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Play>${audioUrl}</Play>
  <Pause length="1"/>
  <Gather numDigits="1" action="/api/lawyer/request" method="POST">
    <Say language="hi-IN">Agar aap lawyer se baat karna chahte hain, to 1 dabaye. Lawyer callback cost ₹99.</Say>
  </Gather>
  <Hangup/>
</Response>`;

    res.setHeader('Content-Type', 'application/xml');
    return res.status(200).send(twiml);
  } catch (err) {
    console.error('Error in transcribe handler:', err);
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>There was an error. Please try again later.</Say>
  <Hangup/>
</Response>`;
    res.setHeader('Content-Type', 'application/xml');
    return res.status(200).send(twiml);
  }
}
