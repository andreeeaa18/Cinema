import Utilizator from "../models/Utilizator.js";
import RefreshToken from "../models/RefreshToken.js";
import { hashPassword } from "./authService.js";
import { assertStrongPassword } from "../utils/password.js";

import { ResourceNotFoundException, DuplicateResourceException } from "../utils/exceptions.js";

const utilizatorService = {
  listUtilizatori() {
    return Utilizator.find().select("-parola");
  },

  async getUtilizatorById(id) {
    const user = await Utilizator.findById(id).select("-parola");
    if (!user) throw new ResourceNotFoundException("Utilizatorul");
    return user;
  },

  findByEmail(email) {
    return Utilizator.findOne({ email });
  },

  async createUtilizator(data) {
    try {
      const existing = await Utilizator.findOne({ email: data.email });
      if (existing) {
        throw new DuplicateResourceException(`Emailul ${data.email} este deja utilizat`);
      }
      assertStrongPassword(data.parola);
      const { puncteBonus, ...rest } = data;
      const created = await Utilizator.create({ ...rest, parola: await hashPassword(data.parola) });
      const { parola, ...safe } = created.toObject();
      return safe;
    } catch (err) {
      if (err.code === 11000) {
        throw new DuplicateResourceException(`Emailul ${data.email} este deja utilizat`);
      }
      throw err;
    }
  },

  async updateUtilizator(id, data) {
    const { puncteBonus, ...updates } = data ?? {};

   
    if (updates.parola !== undefined) {
      assertStrongPassword(updates.parola);
      updates.parola = await hashPassword(updates.parola);
    }

    const utilizator = await Utilizator.findByIdAndUpdate(id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).select("-parola");

    if (!utilizator) {
      throw new ResourceNotFoundException("Utilizatorul");
    }

    if (updates.parola !== undefined || updates.rol !== undefined) {
      await RefreshToken.deleteMany({ utilizator: id });
    }
    return utilizator;
  },

  async deleteUtilizator(id) {
    const user = await Utilizator.findByIdAndDelete(id);
    if (!user) throw new ResourceNotFoundException("Utilizatorul");
    await RefreshToken.deleteMany({ utilizator: id });
  },
};

export default utilizatorService;
