import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../../db/prisma';
import { z } from 'zod';

// Study group schema for validation
const studyGroupSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().min(10).max(500),
  tags: z.array(z.string().min(1).max(20)),
  maxMembers: z.number().min(2).max(50).optional()
});

export async function studyGroupRoutes(app: FastifyInstance) {
  // Create a new study group
  app.post('/community/study-groups', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const validationResult = studyGroupSchema.safeParse(req.body);
    if (!validationResult.success) {
      return reply.status(400).send({ error: validationResult.error.errors });
    }

    const { name, description, tags, maxMembers } = validationResult.data;

    try {
      const studyGroup = await prisma.studyGroup.create({
        data: {
          name,
          description,
          tags,
          creatorId: userId,
          members: [userId], // Add creator as first member
          maxMembers: maxMembers || 10
        }
      });

      return reply.status(201).send(studyGroup);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to create study group' });
    }
  });

  // Get all study groups with pagination
  app.get('/community/study-groups', async (req: FastifyRequest, reply: FastifyReply) => {
    const { page = 1, limit = 10, tags = [], status = 'open' } = req.query as any;

    try {
      const studyGroups = await prisma.studyGroup.findMany({
        where: {
          status,
          tags: tags.length > 0 ? { hasEvery: tags } : undefined
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      });

      const total = await prisma.studyGroup.count({
        where: {
          status,
          tags: tags.length > 0 ? { hasEvery: tags } : undefined
        }
      });

      return reply.send({ studyGroups, total, page, limit });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get study groups' });
    }
  });

  // Get a single study group by ID
  app.get('/community/study-groups/:id', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };

    try {
      const studyGroup = await prisma.studyGroup.findUnique({ where: { id } });
      if (!studyGroup) return reply.status(404).send({ error: 'Study group not found' });
      return reply.send(studyGroup);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get study group' });
    }
  });

  // Join a study group
  app.post('/community/study-groups/:id/join', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const { id } = req.params as { id: string };

    try {
      // Check if study group exists
      const studyGroup = await prisma.studyGroup.findUnique({ where: { id } });
      if (!studyGroup) return reply.status(404).send({ error: 'Study group not found' });

      // Check if user is already a member
      if (studyGroup.members.includes(userId)) {
        return reply.status(400).send({ error: 'Already a member of this study group' });
      }

      // Check if study group is full
      if (studyGroup.members.length >= studyGroup.maxMembers) {
        return reply.status(400).send({ error: 'Study group is full' });
      }

      // Check if study group is open
      if (studyGroup.status !== 'open') {
        return reply.status(400).send({ error: 'Study group is not open for new members' });
      }

      // Add user to members
      const updatedGroup = await prisma.studyGroup.update({
        where: { id },
        data: {
          members: [...studyGroup.members, userId],
          status: studyGroup.members.length + 1 === studyGroup.maxMembers ? 'full' : 'open'
        }
      });

      return reply.send(updatedGroup);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to join study group' });
    }
  });

  // Leave a study group
  app.post('/community/study-groups/:id/leave', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const { id } = req.params as { id: string };

    try {
      // Check if study group exists
      const studyGroup = await prisma.studyGroup.findUnique({ where: { id } });
      if (!studyGroup) return reply.status(404).send({ error: 'Study group not found' });

      // Check if user is a member
      if (!studyGroup.members.includes(userId)) {
        return reply.status(400).send({ error: 'Not a member of this study group' });
      }

      // Remove user from members
      const updatedMembers = studyGroup.members.filter(memberId => memberId !== userId);

      // Update study group
      const updatedGroup = await prisma.studyGroup.update({
        where: { id },
        data: {
          members: updatedMembers,
          status: studyGroup.status === 'full' ? 'open' : studyGroup.status
        }
      });

      return reply.send(updatedGroup);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to leave study group' });
    }
  });
}