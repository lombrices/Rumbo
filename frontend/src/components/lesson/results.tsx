"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import buttons from "@/components/button.module.css";
import { FitText } from "@/components/fit-text";
import type { GlobeRoute } from "@/components/globe/painter";
import type { GlobeTone } from "@/components/globe/palette";
import { HelpTip } from "@/components/help-tip";
import { MasteryLevel } from "@/components/mastery-level";
import type { AtlasCountry } from "@/lib/atlas";
import { CONTINENT_FRAMES } from "@/lib/globe/frames";
import { distanceKm, formatKm } from "@/lib/globe/geo";
import type { Lesson } from "@/lib/lessons";
import { type MasteryTopic, MAX_LEVEL, PROGRESS_HREF } from "@/lib/mastery";
import type { QuestionGlobe } from "./lesson-screen";
import styles from "./results.module.css";
import type { Answer } from "./use-lesson-run";

interface ResultsProps {
  lesson: Lesson;
  countries: AtlasCountry[];
  answers: Answer[];
  levels: Record<string, number>;
  saveProgress: boolean;
  saveFailed: boolean;
  homeHref: string;
}

/** Aciertos en amarillo y fallos en coral. En Mapa, además, la ruta de lo que se tocó al país. */
export function resultsGlobe(
  lesson: Lesson,
  answers: Answer[],
  shownId: string | null,
): QuestionGlobe {
  const tones: Record<string, GlobeTone> = {};
  const routes: GlobeRoute[] = [];
  for (const { question, correct, chosenId } of answers) {
    if (question.type !== "map" || correct || !chosenId) continue;
    tones[chosenId] = "wrong";
    routes.push({ from: chosenId, to: question.country.isoAlpha3 });
  }
  for (const { question, correct } of answers) {
    tones[question.country.isoAlpha3] = correct || question.type === "map" ? "right" : "wrong";
  }
  const base = { tones, routes, flagId: shownId, targetKey: `result-${shownId}` };
  if (!shownId) return { ...base, target: { frame: CONTINENT_FRAMES[lesson.continent.code] } };
  const route = routes.find(({ to }) => to === shownId);
  return { ...base, target: { countryIds: route ? [route.from, route.to] : [shownId] } };
}

/** El resultado en grande: cuántas acertó o, en Mapa, cuánto se desvió. */
export function ResultsTitle({ lesson, countries, answers, saveProgress }: ResultsProps) {
  const score = `${answers.filter((a) => a.correct).length} de ${answers.length}`;
  const isMap = lesson.questions[0].type === "map";
  const detour = answers.reduce((sum, answer) => sum + (detourKm(answer, countries) ?? 0), 0);
  return (
    <div className={styles.title}>
      <h1 tabIndex={-1} ref={focusOnMount}>
        {isMap ? "Tu desvío total" : `Lección de ${lesson.continent.name} completada`}{" "}
        <FitText className={styles.score}>{isMap ? formatKm(detour) : score}</FitText>
      </h1>
      <p>
        {isMap && `${score} a la primera. `}
        {cheer(answers, saveProgress)}
      </p>
    </div>
  );
}

/** El botón que tenía el foco ya no está: se sigue leyendo desde el título. */
const focusOnMount = (el: HTMLElement | null) => el?.focus({ preventScroll: true });

function cheer(answers: Answer[], saveProgress: boolean): string {
  const ratio = answers.filter((a) => a.correct).length / answers.length;
  if (ratio === 1) return "¡Perfecto! No fallaste ninguna.";
  if (ratio >= 0.7) return "¡Muy bien! Vas por buen rumbo.";
  if (ratio < 0.4) return "Cada lección suma. ¡Inténtalo otra vez!";
  return saveProgress
    ? "Buen comienzo. Las que fallaste volverán pronto."
    : "Buen comienzo. Repasa las que fallaste.";
}

/** Km entre el país que se tocó y el correcto. `null` si la pregunta no era de Mapa. */
function detourKm({ question, chosenId }: Answer, countries: AtlasCountry[]): number | null {
  if (question.type !== "map") return null;
  const touched = countries.find((c) => c.isoAlpha3 === chosenId);
  const goal = countries.find((c) => c.isoAlpha3 === question.country.isoAlpha3);
  return touched && goal ? distanceKm(touched, goal) : null;
}

interface ResultsPanelProps extends ResultsProps {
  /** País que se está mostrando en el globo. */
  shownId: string | null;
  onShow: (isoAlpha3: string) => void;
}

/** País por país, y qué hacer después. */
export function ResultsPanel(props: ResultsPanelProps) {
  const { lesson, answers, saveProgress, saveFailed, homeHref } = props;
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const topic: MasteryTopic = lesson.questions[0].type === "flag-to-country" ? "flag" : "capital";
  const things = topic === "flag" ? "banderas" : "capitales";
  return (
    <>
      {saveProgress && (
        <div className={styles.mastery}>
          <h2>Tu dominio</h2>
          <HelpTip label="¿Qué significan los puntos?">
            Cada {topic === "flag" ? "bandera" : "capital"} tiene {MAX_LEVEL} puntos. Si aciertas a
            la primera, ganas un punto y tarda más en volver. Si fallas, pierdes dos y vuelve pronto
            para repasarla.
          </HelpTip>
          <Link href={PROGRESS_HREF[topic]}>Ver mi mundo</Link>
        </div>
      )}
      <div className={styles.lists}>
        <ResultList title="Para repasar" {...props} answers={answers.filter((a) => !a.correct)} />
        <ResultList title="Acertaste" {...props} answers={answers.filter((a) => a.correct)} />
      </div>
      {!saveProgress && (
        <p className={styles.notice}>
          <Link href="/entrar">Inicia sesión</Link> para guardar tu avance: así las {things} que
          fallas vuelven más seguido.
        </p>
      )}
      {saveFailed && (
        <p className={styles.notice} role="alert">
          Algunas respuestas no se pudieron guardar. Comprueba tu conexión.
        </p>
      )}
      <div className={styles.actions}>
        <button
          type="button"
          className={buttons.primary}
          disabled={loading}
          onClick={() => startTransition(() => router.refresh())}
        >
          {loading ? "Preparando…" : "Jugar otra vez"}
        </button>
        <Link href={homeHref} className={buttons.secondary}>
          Inicio
        </Link>
      </div>
    </>
  );
}

function ResultList({
  title,
  answers,
  countries,
  levels,
  shownId,
  onShow,
}: ResultsPanelProps & { title: string }) {
  if (answers.length === 0) return null;
  return (
    <>
      <h3>{title}</h3>
      <ul>
        {answers.map((answer) => {
          const { question, correct, chosenId } = answer;
          const { isoAlpha3, name, flagCode } = question.country;
          const km = correct ? null : detourKm(answer, countries);
          const touched = countries.find((c) => c.isoAlpha3 === chosenId)?.name;
          return (
            <li key={question.id}>
              <button
                type="button"
                className={styles.row}
                aria-pressed={isoAlpha3 === shownId}
                title="Ver en el globo"
                onClick={() => onShow(isoAlpha3)}
              >
                <span className={`${styles.dot} ${correct ? "" : styles.missed}`} />
                {question.type === "flag-to-country" && (
                  <span className={`fi fi-${flagCode} ${styles.flag}`} />
                )}
                <span className={styles.country}>
                  {name}
                  {question.type !== "flag-to-country" && (
                    <small>
                      {question.capital}
                      {km !== null && `. Tocaste ${touched}`}
                    </small>
                  )}
                </span>
                <span className={styles.value}>
                  {km !== null && formatKm(km)}
                  {isoAlpha3 in levels && <MasteryLevel level={levels[isoAlpha3]} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
