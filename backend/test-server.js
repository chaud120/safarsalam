require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:8080', 'http://localhost:8083', 'http://localhost:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.set('io', io);

server.listen(PORT, '0.0.0.0', () => {
  console.log(Server started on port );
});
