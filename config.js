import 'dotenv/config';

const env = process.env;

export const config = {
  port: Number(env.PORT || 3000),
  baseUrl: (env.BASE_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/$/, ''),

  anthropicKey: env.ANTHROPIC_API_KEY || '',
  anthropicModel: env.ANTHROPIC_MODEL || 'claude-haiku-5-5',

  openaiKey: env.OPENAI_API_KEY || '',

  twilio: {
    sid: env.TWILIO_ACCOUNT_SID || '',
    token: env.TWILIO_AUTH_TOKEN || '',
    from: env.TWILIO_WHATSAPP_FROM || '',
  },

  meta: {
    token: env.META_ACCESS_TOKEN || '',
    phoneNumberId: env.META_PHONE_NUMBER_ID || '',
    verifyToken: env.META_VERIFY_TOKEN || 'cvbot-verify',
    appSecret: env.META_APP_SECRET || '',
    graphVersion: env.META_GRAPH_VERSION || 'v25.0',
    appId: env.META_APP_ID || '1694673552276019', // used to upload the profile photo
    graphBase: env.META_GRAPH_BASE || 'https://graph.facebook.com', // only changed for testing
  },

  supabase: {
    url: (env.SUPABASE_URL || '').replace(/\/$/, ''),
    key: env.SUPABASE_SERVICE_KEY || '',
  },

  paymentMode: (env.PAYMENT_MODE || 'mock').toLowerCase(), // free | mock | payfast
  // Prices (change on Render without new code). REFERRALS=off turns the invite-a-friend discount off.
  prices: {
    full: Number(env.PRICE_FULL || 30), // normal price
    invited: Number(env.PRICE_INVITED || 25), // price via a friend's link, or after enough friends paid
    needed: Number(env.REFERRALS_NEEDED || 2), // paying friends needed for the discount
  },
  referrals: (env.REFERRALS || 'on').toLowerCase() !== 'off',
  botNumber: (env.BOT_WA_NUMBER || '27795221113').replace(/\D/g, ''), // used in invite links
  price: Number(env.PRICE_FULL || 30).toFixed(2), // normal price, formatted
  adminKey: env.ADMIN_KEY || '', // password for the /admin stats page (page is off until this is set)

  payfast: {
    merchantId: env.PAYFAST_MERCHANT_ID || '',
    merchantKey: env.PAYFAST_MERCHANT_KEY || '',
    passphrase: env.PAYFAST_PASSPHRASE || '',
    sandbox: (env.PAYFAST_SANDBOX || 'true') === 'true',
  },
};
