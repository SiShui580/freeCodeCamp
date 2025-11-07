import { Static, Type } from '@sinclair/typebox';

// Schema for POST /api/protected/challenge/project-review
export const projectReview = {
  body: Type.Object({
    projectId: Type.String(),
    reviewerId: Type.String(),
    reviewContent: Type.String(),
    rating: Type.Number({ minimum: 1, maximum: 5 })
  }),
  response: {
    200: Type.Object({
      review: Type.Object({
        id: Type.String(),
        projectId: Type.String(),
        reviewerId: Type.String(),
        reviewContent: Type.String(),
        rating: Type.Number(),
        reviewDate: Type.String(),
        status: Type.Union([
          Type.Literal('pending'),
          Type.Literal('approved'),
          Type.Literal('rejected')
        ])
      })
    })
  }
};

export type ProjectReviewRequest = Static<typeof projectReview.body>;
export type ProjectReviewResponse = Static<typeof projectReview.response[200]>;