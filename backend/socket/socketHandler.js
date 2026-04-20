const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Allow user to join a specific server channel
    socket.on('join_channel', (channelId) => {
      socket.join(channelId);
      console.log(`Socket ${socket.id} joined channel ${channelId}`);
    });

    // Handle real-time messaging
    socket.on('send_message', async (data) => {
      try {
        // Save to Database
        const message = await prisma.message.create({
          data: {
            content: data.content,
            channelId: data.channelId,
            senderId: data.senderId,
            fileUrl: data.fileUrl,
            resourceType: data.resourceType
          },
          include: {
            sender: {
              select: { id: true, username: true, imageUrl: true }
            }
          }
        });

        // Broadcast to all clients in the channel
        io.to(data.channelId).emit('receive_message', message);
      } catch (err) {
        console.error('Socket error saving message:', err);
      }
    });

    // WebRTC Signaling Events
    socket.on('call_user', (data) => {
      io.to(data.userToCall).emit('call_user', { 
        signal: data.signalData, 
        from: data.from, 
        name: data.name 
      });
    });

    socket.on('answer_call', (data) => {
      io.to(data.to).emit('call_accepted', data.signal);
    });

    socket.on('join_server', async (data) => {
      // In a real app, you'd fetch the server details or the new member's info
      // and broadcast to everyone in that server
      socket.join(`server_${data.serverId}`);
      io.to(`server_${data.serverId}`).emit('member_joined', data);
    });

    socket.on('delete_message', (data) => {
      // Broadcast to everyone in the channel that a message was deleted
      io.to(data.channelId).emit('message_deleted', data.messageId);
    });

    socket.on('delete_channel', (data) => {
      // Broadcast to everyone in the server that a channel was deleted
      if (data.serverId) {
        io.to(`server_${data.serverId}`).emit('channel_deleted', data.channelId);
      } else {
        // For DMs, broadcast to the channel room itself
        io.to(data.channelId).emit('channel_deleted', data.channelId);
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
};
