import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import { initSocket } from "./socket";
import authRouter from "./routes/auth";
import usersRouter from "./routes/users";
import matchRoutes from "./routes/match";
import messageRoutes from "./routes/messages";
import profilesRoutes from "./routes/profiles";
import notificationsRouter from "./routes/notifications";

const app = express();
app.use(express.json());
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));

app.get("/", (_req, res) => res.send("Halal Match API running"));
app.use("/auth", authRouter);
app.use("/users", usersRouter);

const server = http.createServer(app);
const { notifyUser } = initSocket(server);

app.use("/match", matchRoutes(notifyUser));
app.use("/messages", messageRoutes(notifyUser));
app.use("/profiles", profilesRoutes(notifyUser));
app.use("/notifications", notificationsRouter);

const port = Number(process.env.PORT || 4000);
server.listen(port, () => {
  console.log("Server listening on", port);
});
