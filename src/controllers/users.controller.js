import { query } from '../config/db.js';

/**
 * GET /api/users
 * List all users with pagination (Admin only).
 */
export const listUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get total count
    const countResult = await query('SELECT COUNT(*) FROM users');
    const total = parseInt(countResult.rows[0].count);

    // Get paginated users (never expose password_hash)
    const result = await query(
      `SELECT id, name, email, role, status, created_at, updated_at 
       FROM users 
       ORDER BY created_at DESC 
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id/role
 * Update a user's role (Admin only).
 */
export const updateRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Prevent admin from demoting themselves
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'Self-modification not allowed.',
        message: 'You cannot change your own role.',
      });
    }

    const result = await query(
      `UPDATE users SET role = $1 WHERE id = $2
       RETURNING id, name, email, role, status, updated_at`,
      [role, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
        message: `No user found with ID: ${id}`,
      });
    }

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id/status
 * Update a user's status (Admin only).
 */
export const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Prevent admin from deactivating themselves
    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'Self-modification not allowed.',
        message: 'You cannot change your own status.',
      });
    }

    const result = await query(
      `UPDATE users SET status = $1 WHERE id = $2
       RETURNING id, name, email, role, status, updated_at`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
        message: `No user found with ID: ${id}`,
      });
    }

    res.status(200).json({
      success: true,
      message: `User status updated to ${status}.`,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};
