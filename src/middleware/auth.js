import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

/**
 * Authentication Middleware
 * 
 * Extracts JWT from the Authorization header (Bearer <token>),
 * verifies it, and attaches the full user object to req.user.
 * Also verifies the user is still ACTIVE in the database.
 */
const authenticate = async (req, res, next) => {
  try {
    // 1. Extract token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.',
        message: 'Please include a valid Bearer token in the Authorization header.',
      });
    }

    const token = authHeader.split(' ')[1];

    // 2. Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expired.',
          message: 'Your session has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        success: false,
        error: 'Invalid token.',
        message: 'The provided token is invalid or malformed.',
      });
    }

    // 3. Verify user still exists and is active
    const result = await query(
      'SELECT id, name, email, role, status FROM users WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'User not found.',
        message: 'The user associated with this token no longer exists.',
      });
    }

    const user = result.rows[0];

    if (user.status === 'INACTIVE') {
      return res.status(403).json({
        success: false,
        error: 'Account deactivated.',
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    // 4. Attach user to request
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

export default authenticate;
