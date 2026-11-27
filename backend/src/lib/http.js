export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Express 4 does not catch rejected promises from async handlers.
export const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);
