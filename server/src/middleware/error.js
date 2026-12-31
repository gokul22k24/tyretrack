// 404 for unmatched /api routes.
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// Centralised error handler (Express 4 requires the 4-arg signature).
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // MySQL duplicate key -> 409 Conflict with a friendly message.
  if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    const match = /for key '([^']+)'/.exec(err.sqlMessage || '');
    const key = match ? match[1] : 'unique field';
    message = `A record with the same ${key.replace(/^.*\./, '')} already exists.`;
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    status = 400;
    message = 'The selected vehicle does not exist.';
  } else if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    status = 409;
    message = 'This record is referenced by other data and cannot be deleted.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body.';
  }

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
}
