/**
 * Role-Based Access Control (RBAC) middleware.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied: insufficient role permissions for this resource.',
      });
    }
    next();
  };
}

/**
 * Blocks access to protected student APIs until the student replaces
 * their initial temporary password on first login.
 */
function requirePasswordChanged(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  if (req.user.mustChangePassword) {
    return res.status(403).json({
      code: 'PASSWORD_CHANGE_REQUIRED',
      message: 'You must change your temporary password before accessing portal records.',
    });
  }
  next();
}

module.exports = {
  authorizeRoles,
  requirePasswordChanged,
};
