import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../../db/prisma';
import { z } from 'zod';

// Achievement schema for validation
const achievementSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().min(10).max(500),
  type: z.string().min(3).max(20),
  level: z.string().min(3).max(20),
  certificateUrl: z.string().url().optional()
});

export async function achievementRoutes(app: FastifyInstance) {
  // Create a new achievement
  app.post('/achievements', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const validationResult = achievementSchema.safeParse(req.body);
    if (!validationResult.success) {
      return reply.status(400).send({ error: validationResult.error.errors });
    }

    const { name, description, type, level, certificateUrl } = validationResult.data;

    try {
      const achievement = await prisma.achievement.create({
        data: {
          userId,
          name,
          description,
          type,
          level,
          certificateUrl
        }
      });

      return reply.status(201).send(achievement);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to create achievement' });
    }
  });

  // Get all achievements for current user
  app.get('/achievements', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    try {
      const achievements = await prisma.achievement.findMany({
        where: { userId },
        orderBy: { date: 'desc' }
      });

      return reply.send(achievements);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get achievements' });
    }
  });

  // Get all achievements for a specific user
  app.get('/users/:userId/achievements', async (req: FastifyRequest, reply: FastifyReply) => {
    const { userId } = req.params as { userId: string };

    try {
      const achievements = await prisma.achievement.findMany({
        where: { userId },
        orderBy: { date: 'desc' }
      });

      return reply.send(achievements);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get achievements' });
    }
  });

  // Verify an achievement (admin only)
  app.put('/achievements/:id/verify', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    // TODO: Add admin check

    const { id } = req.params as { id: string };

    try {
      // Check if achievement exists
      const achievement = await prisma.achievement.findUnique({ where: { id } });
      if (!achievement) return reply.status(404).send({ error: 'Achievement not found' });

      // Update achievement to verified
      const verifiedAchievement = await prisma.achievement.update({
        where: { id },
        data: {
          verified: true,
          verifierId: userId
        }
      });

      return reply.send(verifiedAchievement);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to verify achievement' });
    }
  });
}