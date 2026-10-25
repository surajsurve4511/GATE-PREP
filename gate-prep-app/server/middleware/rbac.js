const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient role' });
    }
    next();
  };
};

const requireSelf = (req, res, next) => {
  if (!req.user || req.user.id.toString() !== req.params.userId.toString()) {
    return res.status(403).json({ error: 'Forbidden: Cannot access other user resources' });
  }
  next();
};

module.exports = { requireRole, requireSelf };
