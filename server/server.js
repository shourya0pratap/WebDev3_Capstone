const mongoose = require('mongoose');

let server;
let shuttingDown = false;

function shutdown(error) {
  console.error(error);
  if (shuttingDown) return;
  shuttingDown = true;
  // Bound shutdown time if an open request or database connection stalls.
  setTimeout(() => process.exit(1), 5000).unref();
  const disconnect = () => mongoose.disconnect().finally(() => process.exit(1));
  if (server?.listening) server.close(disconnect);
  else disconnect();
}

process.on('uncaughtException', shutdown);
process.on('unhandledRejection', shutdown);

async function start() {
  const config = require('./config');
  const connect = require('./config/db');
  const app = require('./app');
  await connect();
  // Wait for unique indexes before allowing writes that rely on them.
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
  server = app.listen(config.port, () => console.log(`TripTrack API listening on port ${config.port}`));
  server.on('error', shutdown);
}

start().catch(shutdown);
