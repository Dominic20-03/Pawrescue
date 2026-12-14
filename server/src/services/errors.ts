/**
 * Error thrown by service methods when a domain or validation rule fails
 * with a specific HTTP status code.
 */
export class ServiceError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}
