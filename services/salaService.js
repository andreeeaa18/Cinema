import Sala from "../models/Sala.js";
import { ResourceNotFoundException, DuplicateResourceException } from "../utils/exceptions.js";

const salaService = {
  listSali() {
    return Sala.find();
  },

  async getSalaById(id) {
    const sala = await Sala.findById(id);
    if (!sala) throw new ResourceNotFoundException("Sala");
    return sala;
  },

  async createSala(data) {
    const existing = await Sala.findOne({ nume: data.nume });
    if (existing) {
      throw new DuplicateResourceException(`Sala ${data.nume} exista deja`);
    }
    return await Sala.create(data);
  },

  async updateSala(id, data) {
    const sala = await Sala.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });
    if (!sala) {
      throw new ResourceNotFoundException("Sala");
    }
    return sala;
  },

  async deleteSala(id) {
    const sala = await Sala.findByIdAndDelete(id);
    if (!sala) throw new ResourceNotFoundException("Sala");
  },
};

export default salaService;
