// An error we throw on purpose, with a status code the frontend can understand.
// Used to handle errors in a consistent way across the application
// Extends the built-in Error class
export class AppError extends Error {
  statusCode: number;
  code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}
