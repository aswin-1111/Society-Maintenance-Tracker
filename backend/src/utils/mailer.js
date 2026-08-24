const nodemailer = require('nodemailer');

let transporterPromise = null;

// Lazily builds a transporter. If SMTP_* env vars are set, uses them.
// Otherwise auto-provisions a free Ethereal test inbox so email sending
// works out of the box in dev with zero signup.
function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }

    const testAccount = await nodemailer.createTestAccount();
    console.log('\n[mailer] No SMTP_* env vars set - using a fresh Ethereal test account:');
    console.log(`[mailer]   user: ${testAccount.user}`);
    console.log(`[mailer]   pass: ${testAccount.pass}`);
    console.log('[mailer]   View sent mail at the "preview URL" logged for each message.\n');

    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  })();

  return transporterPromise;
}

async function sendMail({ to, subject, html, text }) {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || 'Society Maintenance <no-reply@society.local>',
      to,
      subject,
      text,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[mailer] Sent "${subject}" to ${to} - preview: ${previewUrl}`);
    } else {
      console.log(`[mailer] Sent "${subject}" to ${to}`);
    }
    return info;
  } catch (err) {
    // Email failures should never break the underlying request (status
    // update / notice creation) - just log so the operator can see it.
    console.error(`[mailer] Failed to send "${subject}" to ${to}:`, err.message);
    return null;
  }
}

function complaintStatusChangedEmail({ residentName, complaintId, category, status, note }) {
  const statusLabel = status.replace('_', ' ');
  return {
    subject: `Complaint #${complaintId} status updated: ${statusLabel}`,
    text: `Hi ${residentName},\n\nYour complaint #${complaintId} (${category}) is now "${statusLabel}".${
      note ? `\n\nNote from admin: ${note}` : ''
    }\n\n- Society Maintenance Tracker`,
    html: `<p>Hi ${residentName},</p><p>Your complaint <strong>#${complaintId}</strong> (${category}) is now <strong>${statusLabel}</strong>.</p>${
      note ? `<p><em>Note from admin:</em> ${note}</p>` : ''
    }<p>- Society Maintenance Tracker</p>`,
  };
}

function importantNoticeEmail({ residentName, title, content }) {
  return {
    subject: `[Important Notice] ${title}`,
    text: `Hi ${residentName},\n\nA new important notice has been posted:\n\n${title}\n${content}\n\n- Society Maintenance Tracker`,
    html: `<p>Hi ${residentName},</p><p>A new important notice has been posted:</p><h3>${title}</h3><p>${content}</p><p>- Society Maintenance Tracker</p>`,
  };
}

module.exports = { sendMail, complaintStatusChangedEmail, importantNoticeEmail };
