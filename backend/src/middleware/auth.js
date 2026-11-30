import jwt from 'jsonwebtoken';

// Resolve the JWT signing secret from environment config with a safe local default
export function getJwtSecret() {
  return process.env.JWT_SECRET || 'rydex_local_jwt_secret_change_for_production_2026';
}

// Generate a long-lived JWT token so users stay signed in across app launches
export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
}

// Express middleware verifying Bearer JWT tokens on protected API routes
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication token is required.' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: Number(payload.sub),
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
