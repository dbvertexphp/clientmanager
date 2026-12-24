const express = require('express');
const EmailTemplate = require('../models/EmailTemplate');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// GET /api/templates
router.get('/', async (req, res) => {
  try {
    const templates = await EmailTemplate.find().sort({ createdAt: -1 });
    return res.json(templates);
  } catch (error) {
    console.error('Fetch templates error:', error);
    return res.status(500).json({ message: 'Failed to load templates.' });
  }
});

// POST /api/templates
router.post('/', async (req, res) => {
  try {
    const { name, subject, body } = req.body;
    if (!name || !subject || !body) {
      return res.status(400).json({ message: 'Template name, subject, and body are required.' });
    }
    const template = await EmailTemplate.create({
      name: name.trim(),
      subject: subject.trim(),
      body,
      createdBy: req.user._id,
    });
    return res.status(201).json(template);
  } catch (error) {
    console.error('Create template error:', error);
    return res.status(500).json({ message: 'Failed to create template.' });
  }
});

// PUT /api/templates/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, subject, body } = req.body;
    const updated = await EmailTemplate.findByIdAndUpdate(
      req.params.id,
      { $set: { name: name?.trim(), subject: subject?.trim(), body } },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Template not found.' });
    }
    return res.json(updated);
  } catch (error) {
    console.error('Update template error:', error);
    return res.status(500).json({ message: 'Failed to update template.' });
  }
});

// PATCH /api/templates/:id/status  { isActive: true|false }
router.patch('/:id/status', async (req, res) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be true or false.' });
    }
    const updated = await EmailTemplate.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Template not found.' });
    }
    return res.json(updated);
  } catch (error) {
    console.error('Toggle template status error:', error);
    return res.status(500).json({ message: 'Failed to update template status.' });
  }
});

// DELETE /api/templates/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await EmailTemplate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Template not found.' });
    }
    return res.json({ message: 'Template deleted.', id: req.params.id });
  } catch (error) {
    console.error('Delete template error:', error);
    return res.status(500).json({ message: 'Failed to delete template.' });
  }
});

module.exports = router;
