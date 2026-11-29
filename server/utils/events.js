const { EventEmitter } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');

const events = new EventEmitter();
const directory = path.resolve(__dirname, '../logs');
let pending = Promise.resolve();

for (const name of ['user:registered', 'user:login', 'review:created']) {
  events.on(name, (details) => {
    // Serialize appends and handle failures locally so logging cannot reject a request.
    pending = pending.then(async () => {
      await fs.mkdir(directory, { recursive: true });
      const line = JSON.stringify({ time: new Date().toISOString(), event: name, ...details });
      await fs.appendFile(path.join(directory, 'events.log'), line + '\n');
    }).catch((error) => console.error('Could not write event log:', error.message));
  });
}

module.exports = events;
