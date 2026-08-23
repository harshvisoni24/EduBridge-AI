import app from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { prisma } from "./config/prisma";

async function start() {
  try {
    await prisma.$connect();
    logger.info("Connected to PostgreSQL database.");
  } catch (err) {
    logger.error("Failed to connect to the database. Check DATABASE_URL in backend/.env.", err);
    process.exit(1);
  }

  app.listen(env.port, () => {
    logger.info(`EduBridge AI backend listening on http://localhost:${env.port}`);
    logger.info(`AI service expected at ${env.aiServiceUrl}`);
    logger.info(`Accepting requests from frontend origin: ${env.corsOrigin}`);
  });
}

start();

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
