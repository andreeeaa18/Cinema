import abonamentService from "../services/abonamentService.js";

const O_ORA = 60 * 60 * 1000;

export function startReinnoireAbonamente() {
  const run = async () => {
    try {
      const result = await abonamentService.reinnoiesteAbonamenteExpirate();
      if (result.abonamenteReinnoite > 0) {
        console.log(`Abonamente reinnoite: ${result.abonamenteReinnoite}`);
      }
    } catch (err) {
      console.error("Reinnoirea abonamentelor a esuat:", err);
    }
  };
  run();
  setInterval(run, O_ORA);
}
