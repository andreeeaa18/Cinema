import Proiectie from "../models/Proiectie.js";
import Film from "../models/Film.js";
import { ResourceNotFoundException, DuplicateResourceException, InvalidDataException } from "../utils/exceptions.js";

const SORT_FIELDS = ["data", "ora", "pret"];

function toNumber(value, name) {
  const number = Number(value);
  if (Number.isNaN(number)) {
    throw new InvalidDataException(`Parametrul '${name}' trebuie sa fie un numar`);
  }
  return number;
}

function toDay(value, name) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime())) {
    throw new InvalidDataException(`Parametrul '${name}' trebuie sa fie o data in format YYYY-MM-DD`);
  }
  return date;
}

function nextDay(date) {
  return new Date(date.getTime() + 24 * 60 * 60 * 1000);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const proiectieService = {
  // GET /api/proiectii?search=&data=&dataMin=&dataMax=&film=&sala=&pretMax=&sortBy=&direction=&page=&size=
  async listProiectii(params) {
    const { search, data, dataMin, dataMax, film, sala, pretMax } = params;
    const sortBy = params.sortBy || "data";
    const direction = params.direction || "asc";
    const page = params.page !== undefined ? toNumber(params.page, "page") : 0;
    const size = params.size !== undefined ? toNumber(params.size, "size") : 10;

    if (!SORT_FIELDS.includes(sortBy)) {
      throw new InvalidDataException(`sortBy trebuie sa fie unul dintre: ${SORT_FIELDS.join(", ")}`);
    }
    if (direction !== "asc" && direction !== "desc") {
      throw new InvalidDataException("direction trebuie sa fie 'asc' sau 'desc'");
    }
    if (!Number.isInteger(page) || page < 0) {
      throw new InvalidDataException("page trebuie sa fie un numar intreg >= 0");
    }
    if (!Number.isInteger(size) || size < 1 || size > 100) {
      throw new InvalidDataException("size trebuie sa fie un numar intreg intre 1 si 100");
    }

    const filter = {};

    if (search) {
      const filme = await Film.find({ titlu: { $regex: escapeRegex(search), $options: "i" } }).select("_id");
      filter.film = { $in: filme.map((f) => f._id) };
    }
    if (film) filter.film = film;
    if (sala) filter.sala = sala;

    if (data) {
      const day = toDay(data, "data");
      filter.data = { $gte: day, $lt: nextDay(day) };
    } else if (dataMin || dataMax) {
      filter.data = {};
      if (dataMin) filter.data.$gte = toDay(dataMin, "dataMin");
      if (dataMax) filter.data.$lt = nextDay(toDay(dataMax, "dataMax"));
    }

    if (pretMax !== undefined) filter.pret = { $lte: toNumber(pretMax, "pretMax") };

    const sort = { [sortBy]: direction === "asc" ? 1 : -1 };
    if (sortBy === "data") sort.ora = sort.data; 
    sort._id = 1;

    const totalElements = await Proiectie.countDocuments(filter);
    const content = await Proiectie.find(filter)
      .populate("film sala")
      .sort(sort)
      .skip(page * size)
      .limit(size);

    return {
      content,
      page,
      size,
      totalElements,
      totalPages: Math.ceil(totalElements / size),
    };
  },

  async getProiectieById(id) {
    const proiectie = await Proiectie.findById(id).populate("film sala");
    if (!proiectie) throw new ResourceNotFoundException("Proiectia");
    return proiectie;
  },

  listByFilm(movieId) {
    return Proiectie.find({ film: movieId }).populate("film sala");
  },

  listBySala(salaId) {
    return Proiectie.find({ sala: salaId }).populate("film sala");
  },

  async createProiectie(data) {
    const { film, sala, ora } = data;

    const hallConflict = await Proiectie.findOne({ sala, ora });
    if (hallConflict) {
      throw new DuplicateResourceException(`Sala selectata are deja o proiectie la ora ${ora}`);
    }

    const filmConflict = await Proiectie.findOne({ film, ora });
    if (filmConflict) {
      throw new DuplicateResourceException(`Filmul selectat este deja programat in alta sala la ora ${ora}`);
    }

    return await Proiectie.create(data);
  },

  async updateProiectie(id, data) {
    const proiectie = await Proiectie.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    }).populate("film sala");
    
    if (!proiectie) {
      throw new ResourceNotFoundException("Proiectia");
    }
    return proiectie;
  },

  async deleteProiectie(id) {
    const proiectie = await Proiectie.findByIdAndDelete(id);
    if (!proiectie) throw new ResourceNotFoundException("Proiectia");
  },
};

export default proiectieService;
