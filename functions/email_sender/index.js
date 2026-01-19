const functions = require('firebase-functions');
const admin = require('firebase-admin');
const sgMail = require('@sendgrid/mail');

admin.initializeApp();

// Prefer Firebase functions config: functions.config().sendgrid.key
// Fallback to process.env.SENDGRID_API_KEY for environments where that's set.
let sendgridKey = null;
try {
  const cfg = functions.config();
  if (cfg && cfg.sendgrid && cfg.sendgrid.key) sendgridKey = cfg.sendgrid.key;
} catch (e) {
  // ignore
}
if (!sendgridKey && process.env.SENDGRID_API_KEY) sendgridKey = process.env.SENDGRID_API_KEY;
if (!sendgridKey) {
  console.warn('SENDGRID API key not configured. Emails will fail until configured via `firebase functions:config:set sendgrid.key="KEY"` or environment variables.');
} else {
  sgMail.setApiKey(sendgridKey);
}

// recipients list can be stored in /config/email_recipients (array) or fallback here
const DEFAULT_RECIPIENTS = ['admin@example.com'];

exports.processEmailOutbox = functions.database
  .ref('/email_outbox/{deviceKey}/{entryId}')
  .onCreate(async (snapshot, context) => {
    const data = snapshot.val();
    const ref = snapshot.ref;
    const subject = data.subject || 'ESP32 Notification';
    const body = data.body || '';
    const device = data.device || context.params.deviceKey;

    // get recipients
    let recipients = DEFAULT_RECIPIENTS;
    const rSnap = await admin.database().ref('/config/email_recipients').once('value');
    if (rSnap.exists()) {
      const val = rSnap.val();
      if (Array.isArray(val)) recipients = val;
      else if (typeof val === 'string') recipients = [val];
    }

    const msg = {
      to: recipients,
      from: 'noreply@yourdomain.com',
      subject: subject,
      text: body,
    };

    try {
      if (!process.env.SENDGRID_API_KEY) {
        console.error('SENDGRID_API_KEY not configured; skipping send');
        await ref.update({ sent: false, error: 'SENDGRID_API_KEY not configured' });
        return null;
      }
      await sgMail.send(msg);
      await ref.update({ sent: true, sent_ts: Date.now() });
      console.log('Email sent for', context.params.entryId);
    } catch (err) {
      console.error('Email send failed', err);
      await ref.update({ sent: false, error: String(err) });
    }

    return null;
  });
