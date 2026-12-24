const mongoose = require('mongoose');

const clientInfoSchema = new mongoose.Schema(
  {
    cityName: { type: String, trim: true, default: '' },
    section: { type: String, trim: true, default: '' },
    clientName: { type: String, required: [true, 'Client Name is required'], trim: true },
    linkedinProfileUrl: { type: String, trim: true, default: '' },
    companyName: { type: String, trim: true, default: '' },
    contactInfo: { type: String, trim: true, default: '' }, // No. / Email
    websiteLink: { type: String, trim: true, default: '' },
    socialSiteLink: { type: String, trim: true, default: '' },
    sentInvitation: { type: String, trim: true, default: 'No' },
    postLink: { type: String, trim: true, default: '' },
    postComment: { type: String, trim: true, default: '' }, // Comment (after post link)
    likes: { type: String, trim: true, default: '' },
    clientInterestedOrReply: { type: String, trim: true, default: '' },
    outreachDate: { type: String, trim: true, default: '' },
    nextFollowUp: { type: String, trim: true, default: '' },
    interestedStatus: { type: String, trim: true, default: 'Pending' },
    past: { type: String, trim: true, default: '' },
    finalComment: { type: String, trim: true, default: '' }, // Comment (after past)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'client_info',
  }
);

module.exports = mongoose.model('ClientInfo', clientInfoSchema);
