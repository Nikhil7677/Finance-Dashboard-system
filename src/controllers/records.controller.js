import { query } from '../config/db.js';

/**
 * GET /api/records
 * List financial records with pagination, filtering, and search.
 * Accessible by: ADMIN, ANALYST
 */
export const listRecords = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const { type, category, startDate, endDate, search } = req.query;

    // Build dynamic WHERE clause
    const conditions = ['r.is_deleted = FALSE'];
    const params = [];
    let paramIndex = 1;

    if (type) {
      conditions.push(`r.type = $${paramIndex++}`);
      params.push(type);
    }

    if (category) {
      conditions.push(`r.category ILIKE $${paramIndex++}`);
      params.push(`%${category}%`);
    }

    if (startDate) {
      conditions.push(`r.date >= $${paramIndex++}`);
      params.push(startDate);
    }

    if (endDate) {
      conditions.push(`r.date <= $${paramIndex++}`);
      params.push(endDate);
    }

    if (search) {
      conditions.push(`(r.notes ILIKE $${paramIndex} OR r.category ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) FROM records r WHERE ${whereClause}`;
    const countResult = await query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated records with creator info
    const dataQuery = `
      SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
             r.created_by, u.name AS created_by_name,
             r.created_at, r.updated_at
      FROM records r
      LEFT JOIN users u ON r.created_by = u.id
      WHERE ${whereClause}
      ORDER BY r.date DESC, r.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    params.push(limit, offset);

    const result = await query(dataQuery, params);

    res.status(200).json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        type: type || null,
        category: category || null,
        startDate: startDate || null,
        endDate: endDate || null,
        search: search || null,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/records/:id
 * Get a single financial record by ID.
 * Accessible by: ADMIN, ANALYST
 */
export const getRecord = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
              r.created_by, u.name AS created_by_name,
              r.created_at, r.updated_at
       FROM records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE r.id = $1 AND r.is_deleted = FALSE`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Record not found.',
        message: `No active record found with ID: ${id}`,
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/records
 * Create a new financial record.
 * Accessible by: ADMIN
 */
export const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const result = await query(
      `INSERT INTO records (amount, type, category, date, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, amount, type, category, date, notes, created_by, created_at`,
      [amount, type, category, date, notes || null, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Financial record created successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/records/:id
 * Update an existing financial record.
 * Accessible by: ADMIN
 */
export const updateRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, type, category, date, notes } = req.body;

    // Check if record exists and is not deleted
    const existing = await query(
      'SELECT id FROM records WHERE id = $1 AND is_deleted = FALSE',
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Record not found.',
        message: `No active record found with ID: ${id}`,
      });
    }

    // Build dynamic UPDATE query — only update provided fields
    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (amount !== undefined) {
      updates.push(`amount = $${paramIndex++}`);
      params.push(amount);
    }
    if (type !== undefined) {
      updates.push(`type = $${paramIndex++}`);
      params.push(type);
    }
    if (category !== undefined) {
      updates.push(`category = $${paramIndex++}`);
      params.push(category);
    }
    if (date !== undefined) {
      updates.push(`date = $${paramIndex++}`);
      params.push(date);
    }
    if (notes !== undefined) {
      updates.push(`notes = $${paramIndex++}`);
      params.push(notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update.',
        message: 'Please provide at least one field to update.',
      });
    }

    params.push(id);

    const result = await query(
      `UPDATE records SET ${updates.join(', ')} 
       WHERE id = $${paramIndex} AND is_deleted = FALSE
       RETURNING id, amount, type, category, date, notes, created_by, created_at, updated_at`,
      params
    );

    res.status(200).json({
      success: true,
      message: 'Financial record updated successfully.',
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/records/:id
 * Soft delete a financial record (sets is_deleted = true).
 * Accessible by: ADMIN
 */
export const deleteRecord = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `UPDATE records SET is_deleted = TRUE
       WHERE id = $1 AND is_deleted = FALSE
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Record not found.',
        message: `No active record found with ID: ${id}`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Record deleted successfully (soft delete).',
      data: { id: result.rows[0].id },
    });
  } catch (err) {
    next(err);
  }
};
