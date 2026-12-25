import http from "http";
import { app } from "./app";
import { env } from "./config/env";
import { setupSocket } from "./socket/socket";
import { startEmailWorker } from "./queues/email.worker";

const server = http.createServer(app);

const start = async () => {
  await setupSocket(server); // real-time notifications
  startEmailWorker(); // background email sender (in a big app this runs as its own process)

  server.listen(env.PORT, () => {
    console.log(`TutorTrack backend running on http://localhost:${env.PORT}`);
  });
};

start();
