/**
 * Role-Based Access Control Middleware
 * 
 * Factory function that returns middleware checking if
 * the authenticated user's role is in the allowed list.
 * 
 * Usage in routes:
 *   router.get('/admin-only', authenticate, checkRole(['ADMIN']), handler);
 *   router.get('/analysts',   authenticate, checkRole(['ADMIN', 'ANALYST']), handler);
 * 
 * @param {string[]} allowedRoles - Array of allowed role strings
 * @returns {Function} Express middleware
 */
const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
        message: 'You must be logged in to access this resource.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions.',
        message: `This action requires one of the following roles: ${allowedRoles.join(', ')}. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
};

export default checkRole;
