import { Router } from 'express';
import {
  getSummary,
  getCategoryBreakdown,
  getRecentActivity,
  getTrends,
} from '../controllers/dashboard.controller.js';
import authenticate from '../middleware/auth.js';

const router = Router();

// All dashboard routes require authentication (any role)
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Dashboard analytics and summaries
 */

/**
 * @swagger
 * /api/dashboard/summary:
 *   get:
 *     summary: Get financial summary (income, expenses, net balance)
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Financial summary data
 */
router.get('/summary', getSummary);

/**
 * @swagger
 * /api/dashboard/categories:
 *   get:
 *     summary: Get category-wise income/expense breakdown
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Category breakdown
 */
router.get('/categories', getCategoryBreakdown);

/**
 * @swagger
 * /api/dashboard/recent:
 *   get:
 *     summary: Get most recent financial entries
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *     responses:
 *       200:
 *         description: Recent activity list
 */
router.get('/recent', getRecentActivity);

/**
 * @swagger
 * /api/dashboard/trends:
 *   get:
 *     summary: Get monthly income vs expense trends
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           default: 2025
 *     responses:
 *       200:
 *         description: Monthly trends data
 */
router.get('/trends', getTrends);

export default router;
