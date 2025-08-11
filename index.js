const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const RoomManager = require('./roomManager');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const roomManager = new RoomManager();

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  const username = socket.handshake.query.username;
  
  if (!userId || !username) {
    socket.disconnect();
    return;
  }

  console.log(`${username} connected (ID: ${userId})`);
  
  // Send room list to new user
  socket.emit('room_list', roomManager.getRooms());
  
  // Room creation
  socket.on('create_room', (roomName) => {
    const newRoom = roomManager.createRoom(roomName, userId);
    socket.emit('room_created', newRoom);
    io.emit('room_list', roomManager.getRooms());
  });
  
  // Join room
  socket.on('join_room', (roomId) => {
    const room = roomManager.joinRoom(roomId, userId);
    if (room) {
      socket.join(roomId);
      socket.emit('room_joined', room);
      
      // Notify room participants
      socket.to(roomId).emit('user_joined', username);
      
      // Send room history
      socket.emit('chat_history', roomManager.getRoomHistory(roomId));
    }
  });
  
  // Leave room
  socket.on('leave_room', (roomId) => {
    const left = roomManager.leaveRoom(roomId, userId);
    if (left) {
      socket.leave(roomId);
      socket.emit('room_left');
      
      // Notify room participants
      socket.to(roomId).emit('user_left', username);
      
      // Update room list
      io.emit('room_list', roomManager.getRooms());
    }
  });
  
  // Handle messages
  socket.on('chat_message', ({ roomId, message }) => {
    roomManager.addMessage(roomId, message);
    socket.to(roomId).emit('chat_message', message);
  });
  
  // Request history
  socket.on('get_history', (roomId) => {
    socket.emit('chat_history', roomManager.getRoomHistory(roomId));
  });
  
  // Handle disconnections
  socket.on('disconnect', () => {
    const rooms = roomManager.getUserRooms(userId);
    rooms.forEach(roomId => {
      roomManager.leaveRoom(roomId, userId);
      socket.to(roomId).emit('user_left', username);
    });
    io.emit('room_list', roomManager.getRooms());
    console.log(`${username} disconnected`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// const express = require('express');
// const http = require('http');
// const { Server } = require('socket.io');
// const cors = require('cors');

// const app = express();
// app.use(cors());
// const server = http.createServer(app);
// const io = new Server(server, {
//   cors: {
//     origin: '*',
//     methods: ['GET', 'POST']
//   }
// });

// // Store chat history (in production use a database)
// const chatHistory = [];
// const users = new Map(); // userId -> { id, username, socketId }

// io.on('connection', (socket) => {
//   const userId = socket.handshake.query.userId;
//   const username = socket.handshake.query.username;
  
//   if (!userId || !username) {
//     socket.disconnect();
//     return;
//   }

//   // Store user information
//   users.set(userId, { id: userId, username, socketId: socket.id });
  
//   console.log(`${username} connected (ID: ${userId})`);
  
//   // Notify others about new user
//   socket.broadcast.emit('user_joined', { id: userId, username });
  
//   // Send chat history to new user
//   socket.emit('chat_history', chatHistory);
  
//   // Handle messages
//   socket.on('chat_message', (msg) => {
//     // Add to history (limit to 100 messages)
//     chatHistory.push(msg);
//     if (chatHistory.length > 100) chatHistory.shift();
    
//     // Broadcast to all clients
//     io.emit('chat_message', msg);
//   });
  
//   // Handle username updates
//   socket.on('update_username', ({ userId, newUsername }) => {
//     if (users.has(userId)) {
//       const user = users.get(userId);
//       const oldUsername = user.username;
//       user.username = newUsername;
      
//       // Notify all clients
//       io.emit('username_updated', { userId, oldUsername, newUsername });
//       console.log(`${oldUsername} changed username to ${newUsername}`);
//     }
//   });
  
//   // Handle disconnections
//   socket.on('disconnect', () => {
//     if (users.has(userId)) {
//       const user = users.get(userId);
//       users.delete(userId);
      
//       // Notify others
//       io.emit('user_left', { id: userId, username: user.username });
//       console.log(`${user.username} disconnected`);
//     }
//   });
// });

// const PORT = process.env.PORT || 3000;
// server.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });