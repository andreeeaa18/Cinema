import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Utilizator from "../models/Utilizator.js";
import { assertStrongPassword } from "../utils/password.js";
import { InvalidDataException, UnauthorizedException } from "../utils/exceptions.js";

export function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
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
    const token = jwt.sign({ sub: user._id.toString(), email: user.email, role: user.rol }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });
    return { token, user: { _id: user._id, nume: user.nume, email: user.email, rol: user.rol } };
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
