export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ResourceNotFoundException extends AppError {
  constructor(resource = "Resursa") {
    super(`${resource} nu a fost gasit/a`, 404);
  }
}

export class DuplicateResourceException extends AppError {
  constructor(message = "Resursa exista deja") {
    super(message, 409);
  }
}

export class InvalidDataException extends AppError {
  constructor(message = "Datele furnizate sunt invalide") {
    super(message, 400);
  }
}

export class UnauthorizedException extends AppError {
  constructor(message = "Autentificare necesara") {
    super(message, 401);
  }
}

export class ForbiddenException extends AppError {
  constructor(message = "Nu aveti permisiunea de a accesa aceasta resursa") {
    super(message, 403);
  }
}

export class TooManyRequestsException extends AppError {
  constructor(message = "Prea multe incercari. Incercati din nou mai tarziu") {
    super(message, 429);
  }
}
