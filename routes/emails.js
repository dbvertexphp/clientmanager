const express = require('express');
const nodemailer = require('nodemailer');
const SentEmail = require('../models/SentEmail');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// Sends (if SMTP configured) and logs a single email. Never throws for SMTP errors.
async function sendAndLog(transporter, user, { clientId, clientName, toEmail, subject, body }) {
  let status = 'Logged (SMTP not configured)';
  let smtpError = null;

  if (transporter) {
    try {
      const plainText = body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: toEmail.trim(),
        subject: subject.trim(),
        text: plainText,
        html: body,
      });
      status = 'Sent';
    } catch (err) {
      console.error(`SMTP send failed for ${toEmail}:`, err.message);
      status = 'Failed';
      smtpError = err.message;
    }
  }

  const record = await SentEmail.create({
    clientId: clientId || null,
    clientName: clientName || '',
    toEmail: toEmail.trim(),
    subject: subject.trim(),
    body,
    status,
    sentBy: user._id,
    sentByName: user.name,
  });

  return { record, smtpError };
}

// GET /api/emails
router.get('/', async (req, res) => {
  try {
    const emails = await SentEmail.find().sort({ createdAt: -1 }).limit(500);
    return res.json(emails);
  } catch (error) {
    console.error('Fetch emails error:', error);
    return res.status(500).json({ message: 'Failed to load sent emails.' });
  }
});

// POST /api/emails  (single)
router.post('/', async (req, res) => {
  try {
    const { toEmail, subject, body } = req.body;
    if (!toEmail || !subject || !body) {
      return res.status(400).json({ message: 'Recipient email, subject, and message body are required.' });
    }

    const transporter = isSmtpConfigured() ? createTransporter() : null;
    const { record, smtpError } = await sendAndLog(transporter, req.user, req.body);

    return res.status(201).json({
      email: record,
      smtpConfigured: isSmtpConfigured(),
      smtpError,
    });
  } catch (error) {
    console.error('Send email error:', error);
    return res.status(500).json({ message: 'Failed to process email.' });
  }
});

// POST /api/emails/bulk
// body: { emails: [{ clientId, clientName, toEmail, subject, body }, ...] }
router.post('/bulk', async (req, res) => {
  try {
    const { emails } = req.body;
    if (!Array.isArray(emails) || !emails.length) {
      return res.status(400).json({ message: 'At least one recipient is required.' });
    }
    if (emails.length > 500) {
      return res.status(400).json({ message: 'Maximum 500 recipients per bulk send.' });
    }

    const transporter = isSmtpConfigured() ? createTransporter() : null;
    const records = [];
    const skipped = [];
    let sent = 0;
    let failed = 0;

    for (const item of emails) {
      const toEmail = (item.toEmail || '').trim();
      if (!EMAIL_REGEX.test(toEmail) || !item.subject || !item.body) {
        skipped.push({ toEmail, reason: 'Invalid email or missing subject/body' });
        continue;
      }
      const { record } = await sendAndLog(transporter, req.user, { ...item, toEmail });
      records.push(record);
      if (record.status === 'Failed') failed += 1;
      else sent += 1;
    }

    return res.status(201).json({
      emails: records,
      summary: { total: emails.length, sent, failed, skipped: skipped.length },
      skipped,
      smtpConfigured: isSmtpConfigured(),
    });
  } catch (error) {
    console.error('Bulk send error:', error);
    return res.status(500).json({ message: 'Failed to process bulk emails.' });
  }
});

// DELETE /api/emails/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await SentEmail.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Email record not found.' });
    }
    return res.json({ message: 'Email deleted.', id: req.params.id });
  } catch (error) {
    console.error('Delete email error:', error);
    return res.status(500).json({ message: 'Failed to delete email record.' });
  }
});

module.exports = router;
