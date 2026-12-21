export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;       // HTTP status you chose, like 404
    this.details = details;     // optional extra info, like a list of bad fields
  }
}