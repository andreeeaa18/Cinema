import jwt from "jsonwebtoken";
import authService from "../services/authService.js";
import {
  UnauthorizedException,
  ForbiddenException,
} from "../utils/exceptions.js";

function toAuthError(err) {
  if (err.name === "TokenExpiredError")
    return new UnauthorizedException("Token expirat");
  return new UnauthorizedException("Token invalid");
}

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new UnauthorizedException("Token lipsa sau format invalid"));
  }
  try {
    const payload = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    if (await authService.isAccessTokenRevoked(payload.jti)) {
      return next(new UnauthorizedException("Token revocat"));
    }
    req.auth = payload;
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (err) {
    next(toAuthError(err));
  }
}

export function requireAdmin(req, res, next) {
  authenticate(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role !== "admin") {
      return next(
        new ForbiddenException(
          "Doar administratorul poate efectua aceasta operatie",
        ),
      );
    }
    next();
  });
}
