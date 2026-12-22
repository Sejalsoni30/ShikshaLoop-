import { MISTAKE_CATEGORIES } from '../constants/mistakes.js';
import { evaluateConceptImprovementStatus } from '../services/mistakeMemoryService.js';

export async function updateMistakeRecord(req, res, next) {
  try {
    const { mistakeId } = req.params;
    const {
      mistakeCategory,
      primaryRootCategory,
      improvementStatus,
      classificationConfidence,
      previousMistakesOnConcept,
      misconceptionExplanation,
      conceptStat
    } = req.body;

    const nowIso = new Date().toISOString();
    const resolvedStatus = conceptStat
      ? evaluateConceptImprovementStatus(conceptStat)
      : improvementStatus;

    const resolvedPrimaryRoot =
      primaryRootCategory ||
      (mistakeCategory && mistakeCategory !== MISTAKE_CATEGORIES.REPEATED_MISTAKE
        ? mistakeCategory
        : undefined);

    const updatedFields = {
      ...(mistakeCategory !== undefined ? { mistakeCategory } : {}),
      ...(resolvedPrimaryRoot !== undefined ? { primaryRootCategory: resolvedPrimaryRoot } : {}),
      ...(resolvedStatus !== undefined ? { improvementStatus: resolvedStatus } : {}),
      ...(classificationConfidence !== undefined ? { classificationConfidence } : {}),
      ...(previousMistakesOnConcept !== undefined ? { previousMistakesOnConcept } : {}),
      ...(misconceptionExplanation !== undefined ? { misconceptionExplanation } : {}),
      statusUpdatedAt: nowIso,
      ...(resolvedStatus === 'mastered' ? { resolvedAt: nowIso } : {})
    };

    res.json({
      success: true,
      data: {
        mistakeId,
        updatedBy: req.user.uid,
        updates: updatedFields
      }
    });
  } catch (err) {
    next(err);
  }
}
