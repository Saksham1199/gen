import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
import rawBody from 'raw-body';

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2022-11-15' });

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const sig = req.headers['stripe-signature'];
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.warn('STRIPE_WEBHOOK_SECRET not set — cannot verify webhook signature');
    return res.status(400).send('Webhook secret not configured');
  }

  let buf;
  try {
    buf = await rawBody(req);
  } catch (err) {
    console.error('raw-body error', err);
    return res.status(400).send('Error reading body');
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const paymentId = session.metadata?.paymentId;
      if (paymentId) {
        await prisma.payment.update({ where: { id: paymentId }, data: { status: 'paid' } });
        // optionally, update call or notify lawyer
      }
    }
    // handle other events as needed
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook handling error', err);
    res.status(500).send('Webhook handler error');
  }
}
