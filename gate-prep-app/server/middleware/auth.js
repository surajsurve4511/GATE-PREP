const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // { id, email, name, role }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
  } catch (error) {
    req.user = null;
  }
  next();
};

module.exports = { authMiddleware, optionalAuth };
