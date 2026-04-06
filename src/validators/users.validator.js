import { body, param } from 'express-validator';

export const updateRoleRules = [
  param('id')
    .isUUID()
    .withMessage('User ID must be a valid UUID.'),

  body('role')
    .notEmpty()
    .withMessage('Role is required.')
    .isIn(['ADMIN', 'ANALYST', 'VIEWER'])
    .withMessage('Role must be one of: ADMIN, ANALYST, VIEWER.'),
];

export const updateStatusRules = [
  param('id')
    .isUUID()
    .withMessage('User ID must be a valid UUID.'),

  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(['ACTIVE', 'INACTIVE'])
    .withMessage('Status must be one of: ACTIVE, INACTIVE.'),
];
