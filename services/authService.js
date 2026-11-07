import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Utilizator from "../models/Utilizator.js";
import RefreshToken from "../models/RefreshToken.js";
import RevokedToken from "../models/RevokedToken.js";
import { assertStrongPassword } from "../utils/password.js";
import { InvalidDataException, UnauthorizedException } from "../utils/exceptions.js";

export function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

const REFRESH_DAYS = Number(process.env.JWT_REFRESH_EXPIRES_DAYS || 7);

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

function signAccessToken(user, jti) {
  return jwt.sign({ sub: user._id.toString(), email: user.email, role: user.rol }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    jwtid: jti,
  });
}

async function issueRefreshToken(userId, accessJti) {
  const token = crypto.randomBytes(48).toString("hex");
  await RefreshToken.create({
    tokenHash: sha256(token),
    utilizator: userId,
    accessJti,
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  });
  return token;
}

const publicUser = (user) => ({ _id: user._id, nume: user.nume, email: user.email, rol: user.rol });

async function issueTokens(user) {
  const jti = crypto.randomUUID();
  return {
    token: signAccessToken(user, jti),
    refreshToken: await issueRefreshToken(user._id, jti),
    user: publicUser(user),
  };
}

const authService = {
  async login({ email, parola }) {
    if (typeof email !== "string" || typeof parola !== "string" || !email.trim() || !parola) {
      throw new InvalidDataException("Email si parola sunt obligatorii");
    }
    const user = await Utilizator.findOne({ email: email.trim().toLowerCase() }).select("+parola");
    const ok = user && (await bcrypt.compare(parola, user.parola));
    if (!ok) {
      throw new UnauthorizedException("Email sau parola incorecta");
    }
    return issueTokens(user);
  },

 
  async refresh({ refreshToken }) {
    if (typeof refreshToken !== "string" || !refreshToken) {
      throw new InvalidDataException("refreshToken este obligatoriu");
    }

    const stored = await RefreshToken.findOneAndDelete({ tokenHash: sha256(refreshToken) });
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException("Refresh token invalid sau expirat");
    }
    const user = await Utilizator.findById(stored.utilizator);
    if (!user) throw new UnauthorizedException("Refresh token invalid sau expirat");
    return issueTokens(user);
  },

  async logout(authPayload, { refreshToken, all } = {}) {
    await RevokedToken.updateOne(
      { jti: authPayload.jti },
      { jti: authPayload.jti, expiresAt: new Date(authPayload.exp * 1000) },
      { upsert: true },
    );
    if (all === true) {
      await RefreshToken.deleteMany({ utilizator: authPayload.sub });
    } else {

      const filters = [{ accessJti: authPayload.jti }];
      if (typeof refreshToken === "string" && refreshToken) filters.push({ tokenHash: sha256(refreshToken) });
      await RefreshToken.deleteMany({ utilizator: authPayload.sub, $or: filters });
    }
  },

  revokeAllRefreshTokens(userId) {
    return RefreshToken.deleteMany({ utilizator: userId });
  },

  isAccessTokenRevoked(jti) {
    return RevokedToken.exists({ jti });
  },

  async seedAdmin() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
    const email = ADMIN_EMAIL.trim().toLowerCase();
    if (await Utilizator.exists({ email })) return;
    assertStrongPassword(ADMIN_PASSWORD);
    await Utilizator.create({ nume: "Administrator", email, rol: "admin", parola: await hashPassword(ADMIN_PASSWORD) });
    console.log(`Admin '${email}' created`);
  },
};

export default authService;
