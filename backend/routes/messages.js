const express = require('express');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();
const router = express.Router();

// Get messages for a channel
router.get('/:channelId', auth, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: { channelId: req.params.channelId },
      include: {
        sender: {
          select: { id: true, username: true, imageUrl: true }
        }
      },
      orderBy: { createdAt: 'asc' },
      take: 50 // Limit to last 50 messages
    });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Post a message (can also be handled via Socket, but REST is good for files/backups)
router.post('/', auth, async (req, res) => {
  const { content, channelId, fileUrl } = req.body;
  if (!content && !fileUrl) return res.status(400).json({ error: 'Message content required' });

  try {
    const message = await prisma.message.create({
      data: {
        content: content || '',
        fileUrl,
        channelId,
        senderId: req.user.id
      },
      include: {
        sender: {
          select: { id: true, username: true, imageUrl: true }
        }
      }
    });
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create message' });
  }
});

// Delete a message
router.delete('/:id', auth, async (req, res) => {
  try {
    const message = await prisma.message.findUnique({
      where: { id: req.params.id }
    });

    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.senderId !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    await prisma.message.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Message deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

module.exports = router;
