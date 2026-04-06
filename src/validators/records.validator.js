import { body, param, query as queryValidator } from 'express-validator';

export const createRecordRules = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required.')
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a positive number.'),

  body('type')
    .notEmpty()
    .withMessage('Type is required.')
    .isIn(['INCOME', 'EXPENSE'])
    .withMessage('Type must be either INCOME or EXPENSE.'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .isLength({ max: 100 })
    .withMessage('Category must be at most 100 characters.'),

  body('date')
    .notEmpty()
    .withMessage('Date is required.')
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date (e.g., 2025-01-15).'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be at most 500 characters.'),
];

export const updateRecordRules = [
  param('id')
    .isUUID()
    .withMessage('Record ID must be a valid UUID.'),

  body('amount')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a positive number.'),

  body('type')
    .optional()
    .isIn(['INCOME', 'EXPENSE'])
    .withMessage('Type must be either INCOME or EXPENSE.'),

  body('category')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category must be at most 100 characters.'),

  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date.'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be at most 500 characters.'),
];

export const recordIdRule = [
  param('id')
    .isUUID()
    .withMessage('Record ID must be a valid UUID.'),
];

export const listRecordsRules = [
  queryValidator('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),

  queryValidator('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),

  queryValidator('type')
    .optional()
    .isIn(['INCOME', 'EXPENSE'])
    .withMessage('Type filter must be INCOME or EXPENSE.'),

  queryValidator('category')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category filter must be at most 100 characters.'),

  queryValidator('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date.'),

  queryValidator('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date.'),

  queryValidator('search')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Search query must be at most 200 characters.'),
];
