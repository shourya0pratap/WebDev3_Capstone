const http = require('node:http');

const server = http.createServer((req, res) => {
  // Core HTTP leaves method matching, status codes and headers to the handler.
  const found = req.method === 'GET' && req.url === '/';
  res.writeHead(found ? 200 : 404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ message: found ? 'Hello from Node HTTP' : 'Route not found' }));
});

server.listen(5050, () => console.log('Raw HTTP demo listening on port 5050'));
