import { ForbiddenException } from "../utils/exceptions.js";
import rezervareService from "../services/rezervareService.js";

const rezervareController = {
  async list(req, res, next) {
    try {
      const { user, proiectie } = req.query;
      let result;

      if (req.user.role !== "admin") {
        result = await rezervareService.listByUtilizator(req.user.id);
      } else if (user) {
        result = await rezervareService.listByUtilizator(user);
      } else if (proiectie) {
        result = await rezervareService.listByProiectie(proiectie);
      } else {
        result = await rezervareService.listRezervari();
      }
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req, res, next) {
    try {
      const reservation = await rezervareService.getRezervareById(
        req.params.id,
      );
      if (
        req.user.role !== "admin" &&
        reservation.utilizator?._id?.toString() !== req.user.id
      ) {
        throw new ForbiddenException("Puteti vedea doar rezervarile proprii");
      }
      res.json(reservation);
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      res.status(201).json(await rezervareService.createRezervare(
          req.user.role === "admin" ? req.body : { ...req.body, utilizator: req.user.id },
        ));
    } catch (err) {
      next(err);
    }
  },

  async calculeazaPret(req, res, next) {
    try {
      const body = req.body ?? {};
      const utilizator = req.user.role === "admin" && body.utilizator ? body.utilizator : req.user.id;
      res.json(await rezervareService.calculeazaPretRezervare({ ...body, utilizator }));
    } catch (err) {
      next(err);
    }
  },

  async checkIn(req, res, next) {
    try {
      res.json(await rezervareService.checkIn(req.params.id));
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const reservation = await rezervareService.updateRezervare(
        req.params.id,
        req.body,
      );
      res.json(reservation);
    } catch (err) {
      next(err);
    }
  },

  async remove(req, res, next) {
    try {
      await rezervareService.deleteRezervare(req.params.id, req.user);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};

export default rezervareController;
