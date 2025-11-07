import { Static, Type } from '@sinclair/typebox';

// Schema for POST /api/protected/challenge/error-analysis
export const errorAnalysis = {
  body: Type.Object({
    challengeId: Type.String(),
    errorCode: Type.String(),
    userCode: Type.String(),
    language: Type.String()
  }),
  response: {
    200: Type.Object({
      analysis: Type.Object({
        errorType: Type.String(),
        explanation: Type.String(),
        solution: Type.String(),
        similarChallenges: Type.Array(
          Type.Object({
            id: Type.String(),
            title: Type.String()
          })
        ),
        learningTips: Type.Array(Type.String())
      })
    })
  }
};

export type ErrorAnalysisRequest = Static<typeof errorAnalysis.body>;
export type ErrorAnalysisResponse = Static<typeof errorAnalysis.response[200]>;