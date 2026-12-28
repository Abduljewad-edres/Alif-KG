import crypto from 'crypto';

/**
 * Payment gateway abstraction for Telebirr and CBE Birr.
 * Uses environment credentials and HMAC-SHA256 webhook verification.
 */
export function getProviderSecret(provider) {
  if (provider === 'Telebirr') {
    return process.env.TELEBIRR_WEBHOOK_SECRET || 'sandbox_telebirr_webhook_secret';
  }
  if (provider === 'CBE Birr') {
    return process.env.CBE_BIRR_WEBHOOK_SECRET || 'sandbox_cbe_webhook_secret';
  }
  return null;
}

export function signWebhookPayload({ provider, paymentId, transactionReference, amount, status }) {
  const secret = getProviderSecret(provider);
  if (!secret) throw new Error(`Unsupported online payment provider: ${provider}`);
  const payload = `${provider}|${paymentId}|${transactionReference}|${Number(amount)}|${status}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyWebhookSignature({ provider, paymentId, transactionReference, amount, status, signature }) {
  const expected = signWebhookPayload({
    provider,
    paymentId,
    transactionReference,
    amount,
    status,
  });
  if (!signature || typeof signature !== 'string') return false;
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function initiateGatewayCheckout({ provider, paymentId, invoiceNumber, amount, studentName }) {
  const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const transactionReference = `${provider === 'Telebirr' ? 'TB' : 'CBE'}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // In production, this calls Telebirr / CBE Birr merchant API with APP_ID / APP_KEY / MERCHANT_ID.
  // In sandbox mode, returns a structured checkout session & signed callback preview for testing.
  return {
    provider,
    paymentId,
    transactionReference,
    checkoutUrl: `${baseUrl}/parent/payment-gateway?paymentId=${encodeURIComponent(paymentId)}&provider=${encodeURIComponent(provider)}&ref=${encodeURIComponent(transactionReference)}&amount=${amount}&invoice=${encodeURIComponent(invoiceNumber)}&student=${encodeURIComponent(studentName)}`,
    sandboxSignaturePreview: signWebhookPayload({
      provider,
      paymentId,
      transactionReference,
      amount,
      status: 'Paid',
    }),
  };
}
