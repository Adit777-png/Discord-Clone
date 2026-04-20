const express = require('express');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');
const prisma = new PrismaClient();
const router = express.Router();

// Get all servers for a user
router.get('/', auth, async (req, res) => {
  try {
    const servers = await prisma.server.findMany({
      where: {
        members: {
          some: { id: req.user.id }
        }
      },
      include: {
        channels: true
      }
    });
    res.json(servers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch servers' });
  }
});

// Create a server
router.post('/', auth, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    const server = await prisma.server.create({
      data: {
        name,
        ownerId: req.user.id,
        members: {
          connect: [{ id: req.user.id }]
        },
        channels: {
          create: [{ name: 'general', type: 'TEXT' }]
        }
      },
      include: { channels: true }
    });
    res.status(201).json(server);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create server' });
  }
});

// Get a single server by ID
router.get('/:id', auth, async (req, res) => {
  try {
     const server = await prisma.server.findUnique({
       where: { id: req.params.id },
       include: {
         channels: true,
         members: { select: { id: true, username: true, imageUrl: true } }
       }
     });
     if(!server) return res.status(404).json({ error: 'Server not found' });
     res.json(server);
  } catch(err) {
     res.status(500).json({ error: 'Server error' });
  }
});

// Explore servers (discovery)
router.get('/explore', auth, async (req, res) => {
  try {
    const servers = await prisma.server.findMany({
      where: {
        NOT: {
          members: {
            some: { id: req.user.id }
          }
        }
      },
      include: {
        _count: {
          select: { members: true }
        }
      },
      take: 20
    });
    res.json(servers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch servers for discovery' });
  }
});

// Join a server
router.post('/:id/join', auth, async (req, res) => {
  try {
    const server = await prisma.server.update({
      where: { id: req.params.id },
      data: {
        members: {
          connect: { id: req.user.id }
        }
      },
      include: {
        channels: true,
        members: { select: { id: true, username: true, imageUrl: true } }
      }
    });
    res.json(server);
  } catch (err) {
    res.status(500).json({ error: 'Failed to join server' });
  }
});

module.exports = router;
