import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../../db/prisma';
import { z } from 'zod';

// Question schema for validation
const questionSchema = z.object({
  title: z.string().min(5).max(100),
  content: z.string().min(10),
  tags: z.array(z.string().min(1).max(20)),
  bounty: z.number().min(0).optional()
});

// Answer schema for validation
const answerSchema = z.object({
  content: z.string().min(5)
});

export async function communityQuestionRoutes(app: FastifyInstance) {
  // Create a new question
  app.post('/community/questions', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const validationResult = questionSchema.safeParse(req.body);
    if (!validationResult.success) {
      return reply.status(400).send({ error: validationResult.error.errors });
    }

    const { title, content, tags, bounty } = validationResult.data;

    try {
      const question = await prisma.communityQuestion.create({
        data: {
          userId,
          title,
          content,
          tags,
          bounty: bounty || 0
        }
      });
      return reply.status(201).send(question);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to create question' });
    }
  });

  // Get all questions with pagination
  app.get('/community/questions', async (req: FastifyRequest, reply: FastifyReply) => {
    const { page = 1, limit = 10, tags = [], status = 'open' } = req.query as any;

    try {
      const questions = await prisma.communityQuestion.findMany({
        where: {
          status,
          tags: tags.length > 0 ? { hasEvery: tags } : undefined
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      });

      const total = await prisma.communityQuestion.count({
        where: {
          status,
          tags: tags.length > 0 ? { hasEvery: tags } : undefined
        }
      });

      return reply.send({ questions, total, page, limit });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get questions' });
    }
  });

  // Get a single question by ID
  app.get('/community/questions/:id', async (req: FastifyRequest, reply: FastifyReply) => {
    const { id } = req.params as { id: string };

    try {
      // Increment view count
      await prisma.communityQuestion.update({
        where: { id },
        data: { views: { increment: 1 } }
      });

      const question = await prisma.communityQuestion.findUnique({
        where: { id },
        include: { answers: true }
      });

      if (!question) return reply.status(404).send({ error: 'Question not found' });
      return reply.send(question);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to get question' });
    }
  });

  // Create a new answer for a question
  app.post('/community/questions/:id/answers', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const { id } = req.params as { id: string };
    const validationResult = answerSchema.safeParse(req.body);
    if (!validationResult.success) {
      return reply.status(400).send({ error: validationResult.error.errors });
    }

    const { content } = validationResult.data;

    try {
      // Check if question exists
      const question = await prisma.communityQuestion.findUnique({ where: { id } });
      if (!question) return reply.status(404).send({ error: 'Question not found' });

      const answer = await prisma.communityAnswer.create({
        data: {
          userId,
          questionId: id,
          content
        }
      });

      return reply.status(201).send(answer);
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to create answer' });
    }
  });

  // Accept an answer for a question
  app.put('/community/questions/:questionId/answers/:answerId/accept', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = req.user?.id;
    if (!userId) return reply.status(401).send({ error: 'Unauthorized' });

    const { questionId, answerId } = req.params as { questionId: string; answerId: string };

    try {
      // Check if question exists and is owned by the user
      const question = await prisma.communityQuestion.findUnique({ where: { id: questionId } });
      if (!question) return reply.status(404).send({ error: 'Question not found' });
      if (question.userId !== userId) return reply.status(403).send({ error: 'Forbidden' });

      // Check if answer exists and belongs to the question
      const answer = await prisma.communityAnswer.findUnique({ where: { id: answerId } });
      if (!answer) return reply.status(404).send({ error: 'Answer not found' });
      if (answer.questionId !== questionId) return reply.status(400).send({ error: 'Answer does not belong to this question' });

      // Update question to accept the answer
      await prisma.communityQuestion.update({
        where: { id: questionId },
        data: { acceptedAnswerId: answerId, status: 'resolved' }
      });

      // Update answer to mark as accepted
      await prisma.communityAnswer.update({
        where: { id: answerId },
        data: { isAccepted: true }
      });

      return reply.send({ message: 'Answer accepted successfully' });
    } catch (error) {
      return reply.status(500).send({ error: 'Failed to accept answer' });
    }
  });
}