// Custom errors so our Express error handler knows the exact tea without guessing.
export class AuthExpiredError extends Error {
  constructor(message = 'UC anonymous session expired or invalid -- time for a fresh slay') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export class UpstreamTimeoutError extends Error {
  constructor(message = 'UC registration server ghosted us (request timed out)') {
    super(message);
    this.name = 'UpstreamTimeoutError';
  }
}
