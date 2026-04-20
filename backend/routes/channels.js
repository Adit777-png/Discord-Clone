const express = require('express');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();
const router = express.Router();

// Create a channel within a server
router.post('/', auth, async (req, res) => {
  const { name, serverId, type } = req.body;
  
  if (!name || !serverId) return res.status(400).json({ error: 'Missing requirements' });

  try {
    const server = await prisma.server.findUnique({ where: { id: serverId } });
    if (!server) return res.status(404).json({ error: 'Server not found' });
    if (server.ownerId !== req.user.id) return res.status(403).json({ error: 'Only owners can create channels' });

    const channel = await prisma.channel.create({
      data: {
        name,
        serverId,
        type: type || 'TEXT'
      }
    });

    res.status(201).json(channel);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create channel' });
  }
});

// Delete a channel
router.delete('/:id', auth, async (req, res) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: { id: req.params.id },
      include: { server: true, members: true }
    });

    if (!channel) return res.status(404).json({ error: 'Channel not found' });

    // Permissions check
    if (channel.isDirectMessage) {
      const isMember = channel.members.some(m => m.id === req.user.id);
      if (!isMember) return res.status(403).json({ error: 'Unauthorized' });
    } else {
      if (channel.server.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Only server owners can delete channels' });
      }
    }

    await prisma.channel.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Channel deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete channel' });
  }
});

module.exports = router;
