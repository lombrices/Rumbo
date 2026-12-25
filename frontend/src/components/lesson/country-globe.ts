import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import type { QuestionGlobe } from "./lesson-screen";
import type { LessonRun } from "./use-lesson-run";

/**
 * El globo de una pregunta que no se responde en él: muestra dónde queda el
 * país. Si la pregunta no lo nombra (`isNamed`), espera a la respuesta.
 */
export function countryGlobe(
  { turn, answered, chosenId }: LessonRun,
  continentCode: string,
  isNamed: boolean,
): QuestionGlobe {
  const countryId = turn!.question.country.isoAlpha3;
  if (answered) {
    return {
      tones: { ...(chosenId && { [chosenId]: "wrong" }), [countryId]: "right" },
      flagId: countryId,
      target: { countryIds: chosenId ? [countryId, chosenId] : [countryId] },
      targetKey: `${turn!.key}-answered`,
    };
  }
  if (isNamed) {
    return {
      tones: { [countryId]: "selected" },
      target: { countryIds: [countryId] },
      targetKey: turn!.key,
    };
  }
  return { target: { frame: CONTINENT_FRAMES[continentCode] }, targetKey: turn!.key };
}
