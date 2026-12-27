import { ZodError } from 'zod';

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; '),
        issues: parsed.error.issues,
      });
    }
    req[source] = parsed.data;
    next();
  };
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || 'Validation failed' });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds the 5 MB limit.' });
  }
  if (err?.message?.includes('Only image files')) {
    return res.status(400).json({ error: err.message });
  }
  console.error('[API Error]', err?.message || err);
  const status = err?.status || 500;
  res.status(status).json({
    error: status === 500 ? 'An internal server error occurred.' : err.message,
  });
}
