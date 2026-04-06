/**
 * Global Error Handler Middleware
 * 
 * Catches all unhandled errors thrown/passed via next(err) 
 * and returns a consistent JSON error response.
 */
const errorHandler = (err, req, res, _next) => {
  // Log the error in development
  if (process.env.NODE_ENV !== 'test') {
    console.error('❌ Error:', err.stack || err.message);
  }

  // Handle specific known error types
  if (err.code === '23505') {
    // PostgreSQL unique violation
    return res.status(409).json({
      success: false,
      error: 'Duplicate entry.',
      message: 'A record with this information already exists.',
    });
  }

  if (err.code === '23503') {
    // PostgreSQL foreign key violation
    return res.status(400).json({
      success: false,
      error: 'Invalid reference.',
      message: 'The referenced resource does not exist.',
    });
  }

  if (err.code === '22P02') {
    // PostgreSQL invalid text representation (e.g., invalid UUID)
    return res.status(400).json({
      success: false,
      error: 'Invalid input format.',
      message: 'One or more fields contain an invalid format (e.g., malformed UUID).',
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON.',
      message: 'The request body contains invalid JSON.',
    });
  }

  // Default to 500 Internal Server Error
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    error: statusCode === 500 ? 'Internal server error.' : err.message,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Something went wrong. Please try again later.'
        : err.message,
  });
};

export default errorHandler;
