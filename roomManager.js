const { v4: uuidv4 } = require('uuid');

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Room object
    this.roomHistories = new Map(); // roomId -> Message[]
  }

  createRoom(name, creatorId) {
    const roomId = uuidv4();
    const newRoom = {
      id: roomId,
      name,
      createdAt: Date.now(),
      participants: [creatorId]
    };
    
    this.rooms.set(roomId, newRoom);
    this.roomHistories.set(roomId, []);
    return newRoom;
  }

  joinRoom(roomId, userId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    
    if (!room.participants.includes(userId)) {
      room.participants.push(userId);
      this.rooms.set(roomId, room);
    }
    
    return room;
  }

  leaveRoom(roomId, userId) {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    
    room.participants = room.participants.filter(id => id !== userId);
    
    // Delete room if empty
    if (room.participants.length === 0) {
      this.rooms.delete(roomId);
      this.roomHistories.delete(roomId);
    } else {
      this.rooms.set(roomId, room);
    }
    
    return true;
  }

  addMessage(roomId, message) {
    const history = this.roomHistories.get(roomId) || [];
    history.push(message);
    
    // Keep only last 100 messages
    if (history.length > 100) {
      history.shift();
    }
    
    this.roomHistories.set(roomId, history);
  }

  getRoomHistory(roomId) {
    return this.roomHistories.get(roomId) || [];
  }

  getRooms() {
    return Array.from(this.rooms.values());
  }

  getUserRooms(userId) {
    return Array.from(this.rooms.values())
      .filter(room => room.participants.includes(userId))
      .map(room => room.id);
  }
}

module.exports = RoomManager;