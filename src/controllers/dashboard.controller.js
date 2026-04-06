import { query } from '../config/db.js';

/**
 * GET /api/dashboard/summary
 * Returns total income, total expenses, net balance, and record count.
 * Accessible by: ALL authenticated users
 */
export const getSummary = async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expenses,
        COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE -amount END), 0) AS net_balance,
        COUNT(*) AS total_records
      FROM records
      WHERE is_deleted = FALSE
    `);

    const row = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        totalIncome: parseFloat(row.total_income),
        totalExpenses: parseFloat(row.total_expenses),
        netBalance: parseFloat(row.net_balance),
        totalRecords: parseInt(row.total_records),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/categories
 * Returns income and expense totals broken down by category.
 * Accessible by: ALL authenticated users
 */
export const getCategoryBreakdown = async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        category,
        type,
        SUM(amount) AS total,
        COUNT(*) AS count
      FROM records
      WHERE is_deleted = FALSE
      GROUP BY category, type
      ORDER BY total DESC
    `);

    // Restructure into a cleaner format
    const categories = {};
    for (const row of result.rows) {
      if (!categories[row.category]) {
        categories[row.category] = { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
      }
      if (row.type === 'INCOME') {
        categories[row.category].income = parseFloat(row.total);
        categories[row.category].incomeCount = parseInt(row.count);
      } else {
        categories[row.category].expense = parseFloat(row.total);
        categories[row.category].expenseCount = parseInt(row.count);
      }
    }

    // Convert to array with net calculation
    const data = Object.entries(categories).map(([category, values]) => ({
      category,
      income: values.income,
      expense: values.expense,
      net: values.income - values.expense,
      totalTransactions: values.incomeCount + values.expenseCount,
    }));

    // Sort by total transaction volume
    data.sort((a, b) => (b.income + b.expense) - (a.income + a.expense));

    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/recent
 * Returns the 10 most recent financial entries.
 * Accessible by: ALL authenticated users
 */
export const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const cappedLimit = Math.min(limit, 50);

    const result = await query(
      `SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
              u.name AS created_by_name,
              r.created_at
       FROM records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE r.is_deleted = FALSE
       ORDER BY r.created_at DESC
       LIMIT $1`,
      [cappedLimit]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/trends
 * Returns monthly income vs expense for the current year (or a specified year).
 * Query params: ?year=2025
 * Accessible by: ALL authenticated users
 */
export const getTrends = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const result = await query(
      `SELECT 
        DATE_TRUNC('month', date) AS month,
        type,
        SUM(amount) AS total,
        COUNT(*) AS count
      FROM records
      WHERE is_deleted = FALSE
        AND EXTRACT(YEAR FROM date) = $1
      GROUP BY DATE_TRUNC('month', date), type
      ORDER BY month ASC`,
      [year]
    );

    // Build month-by-month structure
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];

    const trends = monthNames.map((name, idx) => ({
      month: name,
      monthNumber: idx + 1,
      income: 0,
      expense: 0,
      net: 0,
    }));

    // Fill in data from query results
    for (const row of result.rows) {
      const monthIdx = new Date(row.month).getMonth();
      if (row.type === 'INCOME') {
        trends[monthIdx].income = parseFloat(row.total);
      } else {
        trends[monthIdx].expense = parseFloat(row.total);
      }
      trends[monthIdx].net = trends[monthIdx].income - trends[monthIdx].expense;
    }

    res.status(200).json({
      success: true,
      data: {
        year,
        trends,
        yearlyTotal: {
          income: trends.reduce((sum, m) => sum + m.income, 0),
          expense: trends.reduce((sum, m) => sum + m.expense, 0),
          net: trends.reduce((sum, m) => sum + m.net, 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
