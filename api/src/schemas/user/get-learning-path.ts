import { Static, Type } from '@sinclair/typebox';

// Schema for GET /api/protected/user/learning-path
export const getLearningPath = {
  response: {
    200: Type.Object({
      learningPath: Type.Object({
        currentProgress: Type.Number(),
        recommendedChallenges: Type.Array(
          Type.Object({
            id: Type.String(),
            title: Type.String(),
            difficulty: Type.Union([
              Type.Literal('beginner'),
              Type.Literal('intermediate'),
              Type.Literal('advanced')
            ])
          })
        ),
        weakAreas: Type.Array(
          Type.Object({
            topic: Type.String(),
            confidence: Type.Number()
          })
        ),
        learningGoals: Type.Array(
          Type.Object({
            id: Type.String(),
            title: Type.String(),
            progress: Type.Number()
          })
        )
      })
    }),
    404: Type.Object({
      error: Type.String()
    })
  }
};

export type GetLearningPathResponse = Static<typeof getLearningPath.response[200]>;