import { validationResult } from 'express-validator';

/**
 * Validation Middleware
 * 
 * Runs after express-validator checks and returns 
 * a formatted 400 response if validation failed.
 * 
 * Usage in routes:
 *   router.post('/records', [...validationRules], validate, handler);
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed.',
      details: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
        value: err.value,
      })),
    });
  }

  next();
};

export default validate;
