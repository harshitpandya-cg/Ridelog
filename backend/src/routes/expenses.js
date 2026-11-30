import { Router } from 'express';
import {
  createExpense,
  deleteExpenseById,
  listExpenses,
  updateExpenseById,
} from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// List all expenses for the authenticated user (optionally filtered by ?vehicleId=)
router.get('/', (req, res) => {
  const vehicleId = req.query.vehicleId || null;
  res.json({ expenses: listExpenses(vehicleId, req.user.id) });
});

// Store a new expense record in the backend database
router.post('/', (req, res) => {
  const { vehicle_id, title, category, amount, date } = req.body || {};
  if (!vehicle_id || !title || amount === undefined || !date) {
    return res.status(400).json({
      error: 'vehicle_id, title, amount, and date are required.',
    });
  }
  try {
    const expense = createExpense(
      {
        ...req.body,
        title: String(title).trim(),
        category: category || 'Other',
      },
      req.user.id
    );
    return res.status(201).json({ expense });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

// Update an existing expense record
router.put('/:id', (req, res) => {
  const { vehicle_id, title, amount, date } = req.body || {};
  if (!vehicle_id || !title || amount === undefined || !date) {
    return res.status(400).json({
      error: 'vehicle_id, title, amount, and date are required.',
    });
  }
  try {
    const updated = updateExpenseById(
      req.params.id,
      { ...req.body, title: String(title).trim() },
      req.user.id
    );
    if (!updated) {
      return res.status(404).json({ error: 'Expense not found.' });
    }
    return res.json({ expense: updated });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

// Delete an expense record
router.delete('/:id', (req, res) => {
  const deleted = deleteExpenseById(req.params.id, req.user.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Expense not found.' });
  }
  return res.json({ deleted: true });
});

export default router;
