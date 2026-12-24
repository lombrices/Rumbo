"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import type { Continent } from "@/lib/countries";
import styles from "./home.module.css";

type Mode = "trivia" | "mapa" | "escribir" | "banderas";

const MODES: { id: Mode; name: string; description: string; path: string; icon: ReactNode }[] = [
  {
    id: "trivia",
    name: "Trivia",
    description: "Elige la respuesta entre 4 opciones",
    path: "/leccion",
    icon: (
      <path d="M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10" />
    ),
  },
  {
    id: "mapa",
    name: "Mapa",
    description: "Ubica cada capital tocando su país",
    path: "/mapa",
    icon: (
      <>
        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </>
    ),
  },
  {
    id: "escribir",
    name: "Escribir",
    description: "Escribe la capital, sin opciones",
    path: "/escribir",
    icon: (
      <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20ZM14 6.5l3.5 3.5" />
    ),
  },
  {
    id: "banderas",
    name: "Banderas",
    description: "Reconoce el país por su bandera",
    path: "/banderas",
    icon: <path d="M5 21V4M5 5c4-2.5 8 2.5 14 0v9c-6 2.5-10-2.5-14 0" />,
  },
];

/** Primero cómo jugar y después dónde. El modo queda en la URL para volver al mismo. */
export function GamePicker({ continents }: { continents: Continent[] }) {
  const params = useSearchParams();
  const mode = MODES.find((m) => m.id === params.get("modo")) ?? MODES[0];

  function chooseMode(id: Mode) {
    window.history.replaceState(null, "", id === MODES[0].id ? "/" : `/?modo=${id}`);
  }

  return (
    <>
      <fieldset className={styles.modes}>
        <legend>¿Cómo quieres jugar?</legend>
        {MODES.map((m) => (
          <label key={m.id} className={styles.mode}>
            <input
              type="radio"
              name="modo"
              value={m.id}
              checked={m.id === mode.id}
              onChange={() => chooseMode(m.id)}
            />
            <svg viewBox="0 0 24 24" aria-hidden className={styles.modeIcon}>
              {m.icon}
            </svg>
            <span className={styles.modeText}>
              <span className={styles.modeName}>{m.name}</span>
              <span className={styles.modeDescription}>{m.description}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <h2>¿Por dónde empiezas?</h2>
      <p className={styles.lead}>Puedes jugar los continentes en el orden que quieras.</p>
      <ul className={styles.continents}>
        {continents.map((continent) => (
          <li key={continent.code}>
            <Link href={`${mode.path}/${continent.code}`} className={styles.continent}>
              <span className={styles.continentName}>{continent.name}</span>
              <span className={styles.continentCount}>{continent.countryCount} países</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
