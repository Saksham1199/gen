// Twilio will POST here for an incoming call. Respond with TwiML <Gather> to record speech.
export default function handler(req, res) {
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather input="speech dtmf" language="hi-IN" speechTimeout="auto" action="/api/call/transcribe" method="POST">
    <Say language="hi-IN">Namaste! Aapko kis kanooni madad ki zaroorat hai? Kripya boliye.</Say>
  </Gather>
  <Say language="en-US">We did not receive your response. Please call again.</Say>
  <Hangup/>
</Response>`;
  res.setHeader('Content-Type', 'application/xml');
  res.status(200).send(twiml);
}
