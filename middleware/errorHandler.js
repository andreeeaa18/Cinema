
export function notFoundHandler(req, res) {
  res.status(404).json({
    status: 404,
    error: "Client Error",
    message: "Ruta nu a fost gasita",
    timestamp: new Date().toISOString(),
  });
}

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message;

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "JSON invalid in corpul cererii";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Valoare invalida pentru campul '${err.path}'`;
  } else if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = `Erori de validare: ${Object.values(err.errors).map((e) => e.message).join(", ")}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Resursa exista deja";
  }

  if (typeof statusCode !== "number" || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }
  if (statusCode >= 500) {
    console.error(err);
    message = "Eroare interna a serverului";
  }

  res.status(statusCode).json({
    status: statusCode,
    error: statusCode < 500 ? "Client Error" : "Server Error",
    message,
    timestamp: new Date().toISOString(),
  });
}
