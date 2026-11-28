import Rezervare from "../models/Rezervare.js";
import Proiectie from "../models/Proiectie.js";
import Utilizator from "../models/Utilizator.js";
import Abonament, {
  TIPURI_ABONAMENT,
  PUNCTE_FARA_ABONAMENT,
} from "../models/Abonament.js";
import {
  ResourceNotFoundException,
  DuplicateResourceException,
  InvalidDataException,
  ForbiddenException,
} from "../utils/exceptions.js";

function stergeCampuriServer(data) {
  const {
    pretTotal,
    bileteGratuiteFolosite,
    checkIn,
    dataCheckIn,
    puncteAcordate,
    ...rest
  } = data;
  return rest;
}

function rotunjeste(value) {
  return Math.round(value * 100) / 100;
}

async function calculeazaPret(utilizatorId, proiectie, numarBilete) {
  const abonament = await Abonament.findOne({
    utilizator: utilizatorId,
    activ: true,
  });

  const pretBilet = proiectie.pret;
  const pretInitial = rotunjeste(pretBilet * numarBilete);

  if (!abonament) {
    return {
      tipAbonament: null,
      pretBilet,
      numarBilete,
      pretInitial,
      bileteGratuite: 0,
      reducere: 0,
      pretTotal: pretInitial,
    };
  }

  const reguli = TIPURI_ABONAMENT[abonament.tip];
  const bileteGratuite = Math.min(abonament.bileteGratuiteRamase, numarBilete);
  const biletePlatite = numarBilete - bileteGratuite;
  const pretTotal = rotunjeste(
    biletePlatite * pretBilet * (1 - reguli.reducere / 100),
  );

  return {
    tipAbonament: abonament.tip,
    pretBilet,
    numarBilete,
    pretInitial,
    bileteGratuite,
    reducere: reguli.reducere,
    pretTotal,
    abonament,
  };
}

const rezervareService = {
  async calculeazaPretRezervare(data) {
    if (!Array.isArray(data.locuri) || data.locuri.length === 0) {
      throw new InvalidDataException("Trebuie specificat cel putin un loc");
    }
    if (!data.proiectie) {
      throw new InvalidDataException("proiectie este obligatorie");
    }
    const proiectie = await Proiectie.findById(data.proiectie);
    if (!proiectie) throw new ResourceNotFoundException("Proiectia");

    const utilizator = await Utilizator.findById(data.utilizator);
    if (!utilizator) throw new ResourceNotFoundException("Utilizatorul");

    const { abonament, ...pret } = await calculeazaPret(
      utilizator._id,
      proiectie,
      data.locuri.length,
    );
    return pret;
  },

  async checkIn(id) {
    const rezervare = await Rezervare.findById(id);
    if (!rezervare) throw new ResourceNotFoundException("Rezervarea");
    if (rezervare.checkIn) {
      throw new DuplicateResourceException(
        "Check-in-ul a fost deja facut pentru aceasta rezervare",
      );
    }

    const abonament = await Abonament.findOne({
      utilizator: rezervare.utilizator,
      activ: true,
    });
    const punctePerBilet = abonament
      ? TIPURI_ABONAMENT[abonament.tip].punctePerBilet
      : PUNCTE_FARA_ABONAMENT;
    const puncte = punctePerBilet * rezervare.locuri.length;

    const utilizator = await Utilizator.findByIdAndUpdate(
      rezervare.utilizator,
      { $inc: { puncteBonus: puncte } },
      { returnDocument: "after" },
    );
    if (!utilizator) throw new ResourceNotFoundException("Utilizatorul");

    rezervare.checkIn = true;
    rezervare.dataCheckIn = new Date();
    rezervare.puncteAcordate = puncte;
    await rezervare.save();

    return {
      rezervare,
      puncteAcordate: puncte,
      puncteTotale: utilizator.puncteBonus,
    };
  },

  async listRezervari() {
    return await Rezervare.find().populate("proiectie utilizator");
  },

  async getRezervareById(id) {
    const reservation = await Rezervare.findById(id).populate(
      "proiectie utilizator",
    );
    if (!reservation) {
      throw new ResourceNotFoundException("Rezervarea");
    }
    return reservation;
  },

  async listByUtilizator(userId) {
    return await Rezervare.find({ utilizator: userId }).populate(
      "proiectie utilizator",
    );
  },

  async listByProiectie(proiectieId) {
    return await Rezervare.find({ proiectie: proiectieId }).populate(
      "proiectie utilizator",
    );
  },

  async createRezervare(data) {
    if (
      !data.locuri ||
      !Array.isArray(data.locuri) ||
      data.locuri.length === 0
    ) {
      throw new InvalidDataException("Trebuie specificat cel putin un loc");
    }

    const proiectie = await Proiectie.findById(data.proiectie).populate("sala");
    if (!proiectie) {
      throw new ResourceNotFoundException("Proiectia");
    }

    const utilizator = await Utilizator.findById(data.utilizator);
    if (!utilizator) {
      throw new ResourceNotFoundException("Utilizatorul");
    }

    const sala = proiectie.sala;
    const maxRanduri = sala.randuri;
    const maxLocuriPeRand = sala.locuriPeRand;

    for (const seat of data.locuri) {
      if (!/^\d+-\d+$/.test(seat)) {
        throw new InvalidDataException(
          `Formatul locului ${seat} este invalid. Folositi formatul 'rand-loc'`,
        );
      }

      const [rand, loc] = seat.split("-").map(Number);

      if (rand < 1 || rand > maxRanduri || loc < 1 || loc > maxLocuriPeRand) {
        throw new InvalidDataException(
          `Locul ${seat} este in afara limitei salei (Max: ${maxRanduri} randuri, ${maxLocuriPeRand} locuri/rand)`,
        );
      }
    }

    const uniqueSeats = new Set(data.locuri);
    if (uniqueSeats.size !== data.locuri.length) {
      throw new InvalidDataException(
        "Ati introdus aceleasi locuri de mai multe ori in cerere",
      );
    }

    const otherReservations = await Rezervare.find({
      proiectie: data.proiectie,
    });
    const allTakenSeats = [];
    for (const res of otherReservations) {
      allTakenSeats.push(...res.locuri);
    }

    for (const seat of data.locuri) {
      if (allTakenSeats.includes(seat)) {
        throw new DuplicateResourceException(
          `Locul ${seat} este deja rezervat`,
        );
      }
    }

    const { abonament, pretTotal, bileteGratuite } = await calculeazaPret(
      utilizator._id,
      proiectie,
      data.locuri.length,
    );

    try {
      const rezervare = await Rezervare.create({
        ...stergeCampuriServer(data),
        pretTotal,
        bileteGratuiteFolosite: bileteGratuite,
      });
      if (abonament && bileteGratuite > 0) {
        abonament.bileteGratuiteRamase -= bileteGratuite;
        await abonament.save();
      }
      return rezervare;
    } catch (err) {
      if (err.code === 11000) {
        throw new DuplicateResourceException(
          "Unul sau mai multe locuri tocmai au fost rezervate",
        );
      }
      throw err;
    }
  },

  async updateRezervare(id, data) {
    const existing = await Rezervare.findById(id);
    if (!existing) {
      throw new ResourceNotFoundException("Rezervarea");
    }

    const proiectieId = data.proiectie || existing.proiectie;
    const locuri = data.locuri || existing.locuri;

    if (!locuri || !Array.isArray(locuri) || locuri.length === 0) {
      throw new InvalidDataException("Trebuie specificat cel putin un loc");
    }

    const proiectie = await Proiectie.findById(proiectieId).populate("sala");
    if (!proiectie) {
      throw new ResourceNotFoundException("Proiectia");
    }

    if (data.utilizator) {
      const utilizator = await Utilizator.findById(data.utilizator);
      if (!utilizator) {
        throw new ResourceNotFoundException("Utilizatorul");
      }
    }

    const sala = proiectie.sala;

    for (const seat of locuri) {
      if (!/^\d+-\d+$/.test(seat)) {
        throw new InvalidDataException(`Formatul locului ${seat} este invalid`);
      }
      const [rand, loc] = seat.split("-").map(Number);
      if (
        rand < 1 ||
        rand > sala.randuri ||
        loc < 1 ||
        loc > sala.locuriPeRand
      ) {
        throw new InvalidDataException(
          `Locul ${seat} este invalid pentru aceasta sala`,
        );
      }
    }

    const uniqueSeats = new Set(locuri);
    if (uniqueSeats.size !== locuri.length) {
      throw new InvalidDataException("Ati introdus locuri duplicate");
    }

    const otherReservations = await Rezervare.find({
      proiectie: proiectieId,
      _id: { $ne: id },
    });
    const allTakenSeats = [];
    for (const res of otherReservations) {
      allTakenSeats.push(...res.locuri);
    }

    for (const seat of locuri) {
      if (allTakenSeats.includes(seat)) {
        throw new DuplicateResourceException(
          `Locul ${seat} este deja rezervat de altcineva`,
        );
      }
    }

    return await Rezervare.findByIdAndUpdate(id, stergeCampuriServer(data), {
      returnDocument: "after",
      runValidators: true,
    }).populate("proiectie utilizator");
  },

  async deleteRezervare(id, actor) {
    const reservation = await Rezervare.findById(id);
    if (!reservation) {
      throw new ResourceNotFoundException("Rezervarea");
    }

    if (
      actor.role !== "admin" &&
      reservation.utilizator.toString() !== actor.id
    ) {
      throw new ForbiddenException("Puteti anula doar rezervarile proprii");
    }
    await reservation.deleteOne();

    if (!reservation.checkIn && reservation.bileteGratuiteFolosite > 0) {
      await Abonament.updateOne(
        { utilizator: reservation.utilizator },
        { $inc: { bileteGratuiteRamase: reservation.bileteGratuiteFolosite } },
      );
    }
    return reservation;
  },
};

export default rezervareService;
