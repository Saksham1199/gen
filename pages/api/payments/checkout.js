import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
const prisma = new PrismaClient();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2022-11-15' });

// POST: create a checkout session and a pending Payment record, return session URL
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { amount, callId, currency = 'usd', customerEmail } = req.body || {};
  if (!amount || isNaN(Number(amount))) return res.status(400).json({ error: 'Invalid amount' });
  if (!callId) return res.status(400).json({ error: 'callId is required for Payment' });

  try {
    // create pending payment record
    const payment = await prisma.payment.create({
      data: {
        amount: Math.round(Number(amount) * 100),
        status: 'pending',
        callId,
      },
    });

    // create Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [{ price_data: { currency, product_data: { name: `Lawyer callback ${callId}` }, unit_amount: Math.round(Number(amount) * 100) }, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/payments/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/payments/cancel`,
      metadata: { paymentId: payment.id, callId },
      customer_email: customerEmail || undefined,
    });

    return res.status(201).json({ paymentId: payment.id, url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('checkout error', err);
    // Fallback to stub if STRIPE_SECRET_KEY not set
    if (!process.env.STRIPE_SECRET_KEY) {
      const checkoutUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/payments/checkout/${Date.now()}`;
      return res.status(201).json({ paymentId: null, checkoutUrl, status: 'pending', note: 'stripe not configured; returned stub' });
    }
    return res.status(500).json({ error: err.message || 'Internal error' });
  }
}
