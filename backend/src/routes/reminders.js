import { Router } from 'express';
import {
  createReminder,
  deleteReminderById,
  listReminders,
  updateReminderById,
} from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// List all maintenance reminders for the authenticated user
router.get('/', (req, res) => {
  res.json({ reminders: listReminders(req.user.id) });
});

// Create a new reminder record
router.post('/', (req, res) => {
  const { vehicle_id, title, due_date } = req.body || {};
  if (!vehicle_id || !title || !due_date) {
    return res.status(400).json({
      error: 'vehicle_id, title, and due_date are required.',
    });
  }
  try {
    const reminder = createReminder(
      { ...req.body, title: String(title).trim() },
      req.user.id
    );
    return res.status(201).json({ reminder });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

// Update an existing reminder record
router.put('/:id', (req, res) => {
  const { vehicle_id, title, due_date } = req.body || {};
  if (!vehicle_id || !title || !due_date) {
    return res.status(400).json({
      error: 'vehicle_id, title, and due_date are required.',
    });
  }
  try {
    const updated = updateReminderById(
      req.params.id,
      { ...req.body, title: String(title).trim() },
      req.user.id
    );
    if (!updated) {
      return res.status(404).json({ error: 'Reminder not found.' });
    }
    return res.json({ reminder: updated });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

// Delete a reminder record
router.delete('/:id', (req, res) => {
  const deleted = deleteReminderById(req.params.id, req.user.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Reminder not found.' });
  }
  return res.json({ deleted: true });
});

export default router;
