import { ForbiddenException } from "../utils/exceptions.js";
import abonamentService from "../services/abonamentService.js";

const abonamentController = {
  async list(req, res, next) {
    try {
      res.json(await abonamentService.listAbonamente(req.query));
    } catch (err) {
      next(err);
    }
  },

  async getOne(req, res, next) {
    try {
      res.json(await abonamentService.getAbonamentById(req.params.id));
    } catch (err) {
      next(err);
    }
  },

  async getByUtilizator(req, res, next) {
    try {
      if (req.user.role !== "admin" && req.params.userId !== req.user.id) {
        throw new ForbiddenException("Puteti vedea doar propriul abonament");
      }
      res.json(await abonamentService.getAbonamentByUtilizator(req.params.userId));
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      res.status(201).json(await abonamentService.createAbonament(req.body ?? {}));
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      res.json(await abonamentService.updateAbonament(req.params.id, req.body ?? {}));
    } catch (err) {
      next(err);
    }
  },

  async remove(req, res, next) {
    try {
      await abonamentService.deleteAbonament(req.params.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },

  async reinnoire(req, res, next) {
    try {
      res.json(await abonamentService.reinnoiesteAbonamenteExpirate());
    } catch (err) {
      next(err);
    }
  },
};

export default abonamentController;
