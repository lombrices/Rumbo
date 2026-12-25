import { FitText } from "@/components/fit-text";
import type { AtlasCountry } from "@/lib/atlas";
import { groupThousands } from "@/lib/globe/geo";
import { type CountryProgress, type MasteryTopic, MAX_LEVEL } from "@/lib/mastery";
import styles from "./country-card.module.css";

interface CountryCardProps {
  country: AtlasCountry;
  /** Lo que el jugador sabe de él (`undefined` si no le ha salido), o `null` si juega sin cuenta. */
  progress: Record<MasteryTopic, CountryProgress | undefined> | null;
  onClose: () => void;
}

/** La ficha de un país: sus datos y cómo le va al jugador con él. */
export function CountryCard({ country, progress, onClose }: CountryCardProps) {
  return (
    <div className={styles.card}>
      <span className={`fi fi-${country.flagCode} ${styles.flag}`} aria-hidden="true" />
      <div className={styles.facts}>
        <h2>
          <FitText>{country.name}</FitText>
        </h2>
        <p>{country.capital}</p>
        <p className={styles.place}>
          {country.region}, {groupThousands(country.areaKm2)}&nbsp;km²
        </p>
      </div>
      <button type="button" className={styles.close} aria-label="Cerrar la ficha" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5L19 19M19 5L5 19" />
        </svg>
      </button>
      {progress && (
        <ul className={styles.skills}>
          <Skill name="Capital" progress={progress.capital} />
          <Skill name="Bandera" progress={progress.flag} />
        </ul>
      )}
    </div>
  );
}

const RADIUS = 23;
const LENGTH = 2 * Math.PI * RADIUS;

/** El nivel en un anillo que se va llenando, y los aciertos. */
function Skill({ name, progress }: { name: string; progress: CountryProgress | undefined }) {
  const level = progress?.level ?? 0;
  return (
    <li>
      <svg viewBox="0 0 56 56" role="img" aria-label={`${level} de ${MAX_LEVEL} puntos`}>
        <circle cx="28" cy="28" r={RADIUS} />
        {level > 0 && (
          <circle
            className={level === MAX_LEVEL ? styles.full : styles.arc}
            cx="28"
            cy="28"
            r={RADIUS}
            strokeDasharray={`${(LENGTH * level) / MAX_LEVEL} ${LENGTH}`}
          />
        )}
        <text x="28" y="34.5" textAnchor="middle">
          {level}
        </text>
      </svg>
      <span>
        {name}
        <small className={progress?.isDue ? styles.due : ""}>{describe(progress)}</small>
      </span>
    </li>
  );
}

function describe(progress: CountryProgress | undefined): string {
  if (!progress) return "Sin jugar";
  if (progress.isDue) return "Toca repasar";
  return `${progress.correctCount} de ${progress.answerCount} aciertos`;
}
