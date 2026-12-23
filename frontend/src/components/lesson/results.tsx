"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useState, useTransition } from "react";
import type { Lesson } from "@/lib/lessons";
import { MAX_LEVEL } from "@/lib/mastery";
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

/** Pantalla final de una lección, igual para Trivia y Mapa. */
export function Results({ lesson, answers, levels, saveProgress, saveFailed, homeHref }: ResultsProps) {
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
              Cada capital tiene {MAX_LEVEL} puntos. Si aciertas a la primera, ganas un punto y
              tarda más en volver. Si fallas, pierdes dos y vuelve pronto para repasarla.
            </HelpTip>
          </h2>
          <MasteryList
            title="Para repasar"
            answers={missed}
            levels={levels}
            showCapital
          />
          <MasteryList
            title="Acertaste"
            answers={answers.filter((a) => a.correct)}
            levels={levels}
          />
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
                      <strong>{question.country.name}</strong>: {question.capital}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className={styles.saveNotice}>
            <Link href="/entrar">Inicia sesión</Link> para guardar tu avance: así las capitales que
            fallas vuelven más seguido y las que ya sabes, menos.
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

/** Signo de interrogación con una explicación: aparece al pasar el mouse, con el foco o al tocarlo. */
function HelpTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={`${styles.helpTip} ${open ? styles.helpTipOpen : ""}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={styles.helpButton}
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        ?
      </button>
      <span role="tooltip" id={id} className={styles.helpBubble}>
        {children}
      </span>
    </span>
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

/** Nombre del nivel de dominio, para que los puntos se entiendan sin leyenda. */
function levelName(level: number): string {
  if (level === 0) return "Por aprender";
  if (level <= 2) return "Aprendiendo";
  if (level < MAX_LEVEL) return "Casi la sabes";
  return "Dominada";
}

/** Nivel de dominio con su nombre y puntos llenos de 0 a 5; el color acompaña al texto. */
function MasteryLevel({ level }: { level: number }) {
  const tone =
    level === 0
      ? styles.levelNone
      : level <= 2
        ? styles.levelLow
        : level < MAX_LEVEL
          ? styles.levelMid
          : styles.levelHigh;
  return (
    <span className={`${styles.level} ${tone}`} title={`Dominio ${level} de ${MAX_LEVEL}`}>
      <span className={styles.levelName}>{levelName(level)}</span>
      <span className={styles.levelDots} aria-label={`${level} de ${MAX_LEVEL} puntos`} role="img">
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <span key={i} className={`${styles.levelDot} ${i < level ? styles.levelDotOn : ""}`} />
        ))}
      </span>
    </span>
  );
}
