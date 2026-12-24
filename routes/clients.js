const express = require('express');
const ClientInfo = require('../models/ClientInfo');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// GET /api/clients
router.get('/', async (req, res) => {
  try {
    const { search, status, city, section } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.interestedStatus = status;
    }
    if (city && city !== 'All') {
      query.cityName = city;
    }
    if (section && section !== 'All') {
      query.section = section;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { clientName: regex },
        { companyName: regex },
        { cityName: regex },
        { section: regex },
        { contactInfo: regex },
        { interestedStatus: regex },
        { postComment: regex },
        { finalComment: regex },
      ];
    }

    const clients = await ClientInfo.find(query).sort({ createdAt: -1 });
    return res.json(clients);
  } catch (error) {
    console.error('Fetch clients error:', error);
    return res.status(500).json({ message: 'Failed to load clients.' });
  }
});

// POST /api/clients
router.post('/', async (req, res) => {
  try {
    if (!req.body.clientName || !req.body.clientName.trim()) {
      return res.status(400).json({ message: 'Client Name is required.' });
    }

    const client = await ClientInfo.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json(client);
  } catch (error) {
    console.error('Create client error:', error);
    return res.status(500).json({ message: 'Failed to add client.' });
  }
});

// POST /api/clients/bulk
// body: { clients: [{ clientName, email, companyName?, cityName?, section? }, ...] }
// Skips rows whose email already exists in client_info (matched on contactInfo).
router.post('/bulk', async (req, res) => {
  try {
    const { clients } = req.body;
    if (!Array.isArray(clients) || !clients.length) {
      return res.status(400).json({ message: 'No clients provided.' });
    }
    if (clients.length > 2000) {
      return res.status(400).json({ message: 'Maximum 2000 clients per import.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const valid = [];
    const seen = new Set();
    for (const c of clients) {
      const email = String(c.email || '').trim().toLowerCase();
      const name = String(c.clientName || '').trim();
      if (!name || !emailRegex.test(email) || seen.has(email)) continue;
      seen.add(email);
      valid.push({ ...c, email, clientName: name });
    }

    const existing = await ClientInfo.find(
      { contactInfo: { $in: valid.map((v) => v.email) } },
      { contactInfo: 1 }
    );
    const existingSet = new Set(existing.map((e) => String(e.contactInfo).toLowerCase()));

    const toInsert = valid
      .filter((v) => !existingSet.has(v.email))
      .map((v) => ({
        clientName: v.clientName,
        contactInfo: v.email,
        companyName: v.companyName || '',
        cityName: v.cityName || '',
        section: v.section || '',
        outreachDate: new Date().toISOString().slice(0, 10),
        createdBy: req.user._id,
      }));

    const inserted = toInsert.length ? await ClientInfo.insertMany(toInsert) : [];

    return res.status(201).json({
      inserted,
      summary: {
        received: clients.length,
        inserted: inserted.length,
        duplicates: valid.length - inserted.length,
        invalid: clients.length - valid.length,
      },
    });
  } catch (error) {
    console.error('Bulk import clients error:', error);
    return res.status(500).json({ message: 'Failed to import clients.' });
  }
});

// PUT /api/clients/:id
router.put('/:id', async (req, res) => {
  try {
    const updated = await ClientInfo.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Client not found.' });
    }
    return res.json(updated);
  } catch (error) {
    console.error('Update client error:', error);
    return res.status(500).json({ message: 'Failed to update client.' });
  }
});

// DELETE /api/clients/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await ClientInfo.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Client not found.' });
    }
    return res.json({ message: 'Client deleted successfully.', id: req.params.id });
  } catch (error) {
    console.error('Delete client error:', error);
    return res.status(500).json({ message: 'Failed to delete client.' });
  }
});

module.exports = router;
