import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createUser, findUserByEmail, findUserById } from '../db.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';

const router = Router();

// Register a new user account, hash password with bcrypt, and return a JWT token
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanName || !cleanEmail || rawPassword.length < 6) {
      return res.status(400).json({
        error: 'Name, valid email, and password (at least 6 characters) are required.',
      });
    }

    const existing = findUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10);
    const user = createUser({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
    });
    const token = signAuthToken(user);

    return res.status(201).json({ token, user });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Registration failed.' });
  }
});

// Authenticate an existing user by comparing bcrypt password hash and issuing a JWT token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({
        error: 'Email and password are required.',
      });
    }

    const userRecord = findUserByEmail(cleanEmail);
    if (!userRecord) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const matches = await bcrypt.compare(rawPassword, userRecord.password_hash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };
    const token = signAuthToken(user);

    return res.json({ token, user });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Login failed.' });
  }
});

// Return the currently authenticated user's profile from their JWT token
router.get('/me', requireAuth, (req, res) => {
  const user = findUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user });
});

export default router;
