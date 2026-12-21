// Wraps an async route function. If it throws or rejects, the error goes to next(err) and handled to errorHandler.
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};