// Public API của feature matching.
export { default as MatchingIntakePage } from './ui/pages/MatchingIntakePage'
export { default as TherapistRecommendationsPage } from './ui/pages/TherapistRecommendationsPage'

export { matchingRepository } from './data/matchingRepository'
export {
  useSubmitIntakeMutation,
  useRecommendationsQuery,
  useStoredIntakeResult,
} from './data/matchingQueries'

export {
  validateIntakeUseCase,
  validateDemographics,
  validatePhq9Answers,
} from './domain/validateIntakeUseCase'
export { scoreTherapist, preparePatientForScoring, sortByScore } from './domain/matchingScoring'
export {
  demographicsSchema,
  phq9Schema,
  intakeSchema,
  intakeResultSchema,
  therapistMatchSchema,
} from './domain/matchingSchemas'
export { PHQ9_QUESTIONS, SEVERITY_LABELS, SEVERITY_TAGS } from './domain/matching'
