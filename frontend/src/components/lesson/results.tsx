"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { HelpTip } from "@/components/help-tip";
import { MasteryLevel } from "@/components/mastery-level";
import type { Lesson } from "@/lib/lessons";
import { type MasteryTopic, MAX_LEVEL, PROGRESS_HREF } from "@/lib/mastery";
import styles from "./lesson.module.css";
import type { Answer } from "./use-lesson-run";

interface ResultsProps {
  lesson: Lesson;
  answers: Answer[];
  levels: Record<string, number>;
  saveProgress: boolean;
  saveFailed: boolean;
  /** Dónde se elige otro continente, en el mismo modo de juego. */
  homeHref: string;
}

/** Pantalla final de una lección, igual para todos los modos. */
export function Results({ lesson, answers, levels, saveProgress, saveFailed, homeHref }: ResultsProps) {
  const topic: MasteryTopic = lesson.questions.some((q) => q.type === "flag-to-country")
    ? "flag"
    : "capital";
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const score = answers.filter((a) => a.correct).length;
  const missed = answers.filter((a) => !a.correct);
  const ratio = score / answers.length;
  const message =
    ratio === 1
      ? "¡Perfecto! No fallaste ninguna."
      : ratio >= 0.7
        ? "¡Muy bien! Vas por buen rumbo."
        : ratio >= 0.4
          ? saveProgress
            ? "Buen comienzo. Las que fallaste volverán pronto."
            : "Buen comienzo. Repasa las que fallaste."
          : "Cada lección suma. ¡Inténtalo otra vez!";
  return (
    <div className={styles.results}>
      <p className={styles.resultsKicker}>Lección de {lesson.continent.name} completada</p>
      <p className={styles.score}>
        <span className={styles.scoreValue}>{score}</span>
        <span className={styles.scoreTotal}>/{answers.length}</span>
      </p>
      <p className={styles.resultsMessage}>{message}</p>

      {saveProgress ? (
        <section className={styles.mastery}>
          <h2 className={styles.masteryTitle}>
            Tu dominio
            <HelpTip label="¿Qué significan los puntos?">
              Cada {topic === "flag" ? "bandera" : "capital"} tiene {MAX_LEVEL} puntos. Si aciertas a la primera, ganas un punto y
              tarda más en volver. Si fallas, pierdes dos y vuelve pronto para repasarla.
            </HelpTip>
          </h2>
          <MasteryList
            title="Para repasar"
            answers={missed}
            levels={levels}
            showCapital={topic === "capital"}
          />
          <MasteryList
            title="Acertaste"
            answers={answers.filter((a) => a.correct)}
            levels={levels}
          />
          <Link href={PROGRESS_HREF[topic]} className={styles.progressLink}>
            Ver mi mapa del mundo
          </Link>
          {saveFailed && (
            <p className={styles.saveError}>
              Algunas respuestas no se pudieron guardar. Revisa que el backend esté corriendo.
            </p>
          )}
        </section>
      ) : (
        <>
          {missed.length > 0 && (
            <section className={styles.missed}>
              <h2>Para repasar</h2>
              <ul>
                {missed.map(({ question }) => (
                  <li key={question.id}>
                    <span className={`fi fi-${question.country.flagCode}`} aria-hidden />
                    <span>
                      <strong>{question.country.name}</strong>
                      {topic === "capital" && <>: {question.capital}</>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className={styles.saveNotice}>
            <Link href="/entrar">Inicia sesión</Link> para guardar tu avance: así las{" "}
            {topic === "flag" ? "banderas" : "capitales"} que fallas vuelven más seguido y las que ya sabes, menos.
          </p>
        </>
      )}

      <div className={styles.resultsActions}>
        <button
          type="button"
          className={styles.primaryButton}
          disabled={loading}
          onClick={() => startTransition(() => router.refresh())}
        >
          {loading ? "Preparando…" : "Jugar otra vez"}
        </button>
        <Link href={homeHref} className={styles.secondaryButton}>
          Elegir otro continente
        </Link>
      </div>
    </div>
  );
}

function MasteryList({
  title,
  answers,
  levels,
  showCapital = false,
}: {
  title: string;
  answers: Answer[];
  levels: Record<string, number>;
  showCapital?: boolean;
}) {
  if (answers.length === 0) return null;
  return (
    <>
      <h3 className={styles.masteryGroup}>{title}</h3>
      <ul>
        {answers.map(({ question }) => {
          const level = levels[question.country.isoAlpha3];
          return (
            <li key={question.id}>
              <span className={`fi fi-${question.country.flagCode}`} aria-hidden />
              <span className={styles.masteryName}>
                <strong>{question.country.name}</strong>
                {showCapital && <>: {question.capital}</>}
              </span>
              {level !== undefined && <MasteryLevel level={level} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
