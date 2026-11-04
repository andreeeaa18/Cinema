import express from "express";
import routes from "./routes/index.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.get("/", (req, res) => res.json({ message: "Cinema API is running" }));
app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
