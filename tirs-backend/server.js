require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");
const initDatabase = require("./src/scripts/initDatabase");

const PORT = process.env.PORT || 5000;

require("dotenv").config();

const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function startServer() {
  await connectDB();

  if (process.env.AUTO_INIT_DB !== "false") {
    await initDatabase();
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TIRS backend running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start TIRS backend:", error);
  process.exit(1);
});