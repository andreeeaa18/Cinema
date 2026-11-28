import Abonament, { TIPURI_ABONAMENT } from "../models/Abonament.js";
import Utilizator from "../models/Utilizator.js";
import {
  ResourceNotFoundException,
  DuplicateResourceException,
  InvalidDataException,
} from "../utils/exceptions.js";

function oLunaMaiTarziu(date) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
}

function verificaTip(tip) {
  if (!TIPURI_ABONAMENT[tip]) {
    throw new InvalidDataException("Tipul trebuie sa fie Standard, VIP sau Unlimited");
  }
}

const abonamentService = {
  listAbonamente(filters) {
    const query = {};
    if (filters.tip) query.tip = filters.tip;
    if (filters.activ !== undefined) query.activ = filters.activ === "true";
    return Abonament.find(query).populate("utilizator", "nume email puncteBonus");
  },

  async getAbonamentById(id) {
    const abonament = await Abonament.findById(id).populate("utilizator", "nume email puncteBonus");
    if (!abonament) throw new ResourceNotFoundException("Abonamentul");
    return abonament;
  },

  async getAbonamentByUtilizator(userId) {
    const abonament = await Abonament.findOne({ utilizator: userId }).populate("utilizator", "nume email puncteBonus");
    if (!abonament) throw new ResourceNotFoundException("Abonamentul");
    return abonament;
  },

  async createAbonament(data) {
    if (!data.utilizator) throw new InvalidDataException("utilizator este obligatoriu");
    verificaTip(data.tip);

    const utilizator = await Utilizator.findById(data.utilizator);
    if (!utilizator) throw new ResourceNotFoundException("Utilizatorul");

    const existing = await Abonament.findOne({ utilizator: data.utilizator });
    if (existing) throw new DuplicateResourceException("Utilizatorul are deja un abonament");

    return await Abonament.create({
      utilizator: data.utilizator,
      tip: data.tip,
      bileteGratuiteRamase: TIPURI_ABONAMENT[data.tip].bileteGratuitePeLuna,
      dataReinnoire: oLunaMaiTarziu(new Date()),
    });
  },

  async updateAbonament(id, data) {
    const abonament = await Abonament.findById(id);
    if (!abonament) throw new ResourceNotFoundException("Abonamentul");

    if (data.tip !== undefined && data.tip !== abonament.tip) {
      verificaTip(data.tip);
      abonament.tip = data.tip;
      abonament.bileteGratuiteRamase = TIPURI_ABONAMENT[data.tip].bileteGratuitePeLuna;
    }
    if (data.activ !== undefined) {
      if (typeof data.activ !== "boolean") throw new InvalidDataException("activ trebuie sa fie true sau false");
      abonament.activ = data.activ;
    }
    return await abonament.save();
  },

  async deleteAbonament(id) {
    const abonament = await Abonament.findByIdAndDelete(id);
    if (!abonament) throw new ResourceNotFoundException("Abonamentul");
  },

  async reinnoiesteAbonamenteExpirate() {
    const now = new Date();
    const expirate = await Abonament.find({ activ: true, dataReinnoire: { $lte: now } });

    for (const abonament of expirate) {
      abonament.bileteGratuiteRamase = TIPURI_ABONAMENT[abonament.tip].bileteGratuitePeLuna;
      abonament.dataReinnoire = oLunaMaiTarziu(now);
      await abonament.save();
    }
    return { abonamenteReinnoite: expirate.length };
  },
};

export default abonamentService;
