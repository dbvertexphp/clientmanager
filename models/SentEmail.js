const mongoose = require('mongoose');

const sentEmailSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClientInfo',
      default: null,
    },
    clientName: { type: String, trim: true, default: '' },
    toEmail: { type: String, required: [true, 'Recipient email is required'], trim: true },
    subject: { type: String, required: [true, 'Subject is required'], trim: true },
    body: { type: String, required: [true, 'Message body is required'] },
    status: {
      type: String,
      enum: ['Sent', 'Logged (SMTP not configured)', 'Failed'],
      default: 'Sent',
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    sentByName: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'sent_emails',
  }
);

module.exports = mongoose.model('SentEmail', sentEmailSchema);
