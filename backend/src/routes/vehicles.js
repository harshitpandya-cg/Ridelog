import { Router } from 'express';
import {
  createVehicle,
  deleteVehicleById,
  listVehicles,
  updateVehicleById,
} from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// List all vehicles stored for the authenticated user
router.get('/', (req, res) => {
  res.json({ vehicles: listVehicles(req.user.id) });
});

// Create a new vehicle record
router.post('/', (req, res) => {
  const { name } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Vehicle name is required.' });
  }
  const vehicle = createVehicle(
    { ...req.body, name: String(name).trim() },
    req.user.id
  );
  return res.status(201).json({ vehicle });
});

// Update an existing vehicle record
router.put('/:id', (req, res) => {
  const { name } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Vehicle name is required.' });
  }
  const updated = updateVehicleById(
    req.params.id,
    { ...req.body, name: String(name).trim() },
    req.user.id
  );
  if (!updated) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }
  return res.json({ vehicle: updated });
});

// Delete a vehicle record
router.delete('/:id', (req, res) => {
  const deleted = deleteVehicleById(req.params.id, req.user.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }
  return res.json({ deleted: true });
});

export default router;
