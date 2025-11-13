import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export default async function handler(req, res) {
  // Handles when user presses 1 to request a paid callback.
  const body = req.body;
  const digit = body.Digits;
  const from = body.From;

  if (digit !== '1') {
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="hi-IN">Aapne 1 nahi dabaya. Dhanyavaad.</Say>
  <Hangup/>
</Response>`;
    res.setHeader('Content-Type', 'application/xml');
    return res.status(200).send(twiml);
  }

  // Create a Payment record for later processing; in production integrate a payments gateway.
  try {
    // Find or create user by phone
    let user = await prisma.user.findUnique({ where: { phone: from } });
    if (!user) {
      user = await prisma.user.create({ data: { phone: from } });
    }

    const call = await prisma.call.create({ data: { userId: user.id } });
    const payment = await prisma.payment.create({ data: { callId: call.id, amount: 99, status: 'pending' } });

    // Here you'd create a real payment link and send SMS with link; for now we ask Twilio to say that callback will be arranged.
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="hi-IN">Aapka callback request mil gaya hai. Hum aapko ₹99 lene ke baad lawyer se jald call karayenge.</Say>
  <Hangup/>
</Response>`;
    res.setHeader('Content-Type', 'application/xml');
    return res.status(200).send(twiml);
  } catch (err) {
    console.error(err);
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>There was an error handling your request. Please try later.</Say>
  <Hangup/>
</Response>`;
    res.setHeader('Content-Type', 'application/xml');
    return res.status(500).send(twiml);
  }
}
