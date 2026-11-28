import Film from "../models/Film.js";
import {
  ResourceNotFoundException,
  DuplicateResourceException,
  InvalidDataException,
} from "../utils/exceptions.js";

const SORT_FIELDS = ["titlu", "anulLansarii", "durataMin", "gen"];

function toNumber(value, name) {
  const number = Number(value);
  if (Number.isNaN(number)) {
    throw new InvalidDataException(
      `Parametrul '${name}' trebuie sa fie un numar`,
    );
  }
  return number;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const filmService = {
  // GET /api/filme?search=&gen=&anMin=&anMax=&durataMax=&sortBy=&direction=&page=&size=
  async listFilms(params) {
    const { search, gen, anMin, anMax, durataMax } = params;
    const sortBy = params.sortBy || "anulLansarii";
    const direction = params.direction || "desc";
    const page = params.page !== undefined ? toNumber(params.page, "page") : 0;
    const size = params.size !== undefined ? toNumber(params.size, "size") : 10;

    if (!SORT_FIELDS.includes(sortBy)) {
      throw new InvalidDataException(
        `sortBy trebuie sa fie unul dintre: ${SORT_FIELDS.join(", ")}`,
      );
    }
    if (direction !== "asc" && direction !== "desc") {
      throw new InvalidDataException(
        "direction trebuie sa fie 'asc' sau 'desc'",
      );
    }
    if (!Number.isInteger(page) || page < 0) {
      throw new InvalidDataException(
        "page trebuie sa fie un numar intreg >= 0",
      );
    }
    if (!Number.isInteger(size) || size < 1 || size > 100) {
      throw new InvalidDataException(
        "size trebuie sa fie un numar intreg intre 1 si 100",
      );
    }

    const filter = {};
    if (search) filter.titlu = { $regex: escapeRegex(search), $options: "i" };
    if (gen) filter.gen = { $regex: `^${escapeRegex(gen)}$`, $options: "i" };
    if (anMin !== undefined || anMax !== undefined) {
      filter.anulLansarii = {};
      if (anMin !== undefined)
        filter.anulLansarii.$gte = toNumber(anMin, "anMin");
      if (anMax !== undefined)
        filter.anulLansarii.$lte = toNumber(anMax, "anMax");
    }
    if (durataMax !== undefined)
      filter.durataMin = { $lte: toNumber(durataMax, "durataMax") };

    const totalElements = await Film.countDocuments(filter);
    const content = await Film.find(filter)
      .sort({ [sortBy]: direction === "asc" ? 1 : -1, _id: 1 })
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

  async getFilmById(id) {
    const film = await Film.findById(id);
    if (!film) throw new ResourceNotFoundException("Filmul");
    return film;
  },

  async createFilm(data) {
    const existing = await Film.findOne({
      titlu: data.titlu,
      anulLansarii: data.anulLansarii,
    });
    if (existing) {
      throw new DuplicateResourceException(
        `Filmul ${data.titlu} din anul ${data.anulLansarii} exista deja in baza de date`,
      );
    }
    return await Film.create(data);
  },

  async updateFilm(id, data) {
    const film = await Film.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!film) {
      throw new ResourceNotFoundException("Filmul");
    }
    return film;
  },

  async deleteFilm(id) {
    const film = await Film.findByIdAndDelete(id);
    if (!film) throw new ResourceNotFoundException("Filmul");
  },

  cautaDupaGen(gen) {
    return Film.find({ gen });
  },
};

export default filmService;
