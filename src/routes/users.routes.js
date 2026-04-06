import { Router } from 'express';
import { listUsers, updateRole, updateStatus } from '../controllers/users.controller.js';
import { updateRoleRules, updateStatusRules } from '../validators/users.validator.js';
import validate from '../middleware/validate.js';
import authenticate from '../middleware/auth.js';
import checkRole from '../middleware/rbac.js';

const router = Router();

// All user management routes require ADMIN role
router.use(authenticate, checkRole(['ADMIN']));

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management (Admin only)
 */

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: List all users (paginated)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of users
 *       403:
 *         description: Insufficient permissions
 */
router.get('/', listUsers);

/**
 * @swagger
 * /api/users/{id}/role:
 *   patch:
 *     summary: Update a user's role
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role]
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [ADMIN, ANALYST, VIEWER]
 *     responses:
 *       200:
 *         description: Role updated
 *       400:
 *         description: Cannot modify own role
 *       404:
 *         description: User not found
 */
router.patch('/:id/role', updateRoleRules, validate, updateRole);

/**
 * @swagger
 * /api/users/{id}/status:
 *   patch:
 *     summary: Update a user's status
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: Status updated
 *       400:
 *         description: Cannot modify own status
 *       404:
 *         description: User not found
 */
router.patch('/:id/status', updateStatusRules, validate, updateStatus);

export default router;
