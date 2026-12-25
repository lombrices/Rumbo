import type { ReactNode } from "react";
import type { MasteryTopic } from "@/lib/mastery";

export type ModeId = "trivia" | "mapa" | "escribir" | "banderas";

export interface GameMode {
  id: ModeId;
  name: string;
  description: string;
  path: string;
  /** Lo que se aprende jugando así. */
  topic: MasteryTopic;
  icon: ReactNode;
}

export const MODES: GameMode[] = [
  {
    id: "trivia",
    name: "Trivia",
    description: "Elige la respuesta entre 4 opciones",
    path: "/leccion",
    topic: "capital",
    icon: <path d="M4 6h2M10 6h10M4 12h2M10 12h10M4 18h2M10 18h10" />,
  },
  {
    id: "mapa",
    name: "Mapa",
    description: "Ubica cada capital tocando su país",
    path: "/mapa",
    topic: "capital",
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
    topic: "capital",
    icon: (
      <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20ZM14 6.5l3.5 3.5" />
    ),
  },
  {
    id: "banderas",
    name: "Banderas",
    description: "Reconoce el país por su bandera",
    path: "/banderas",
    topic: "flag",
    icon: <path d="M5 21V4M5 5c4-2.5 8 2.5 14 0v9c-6 2.5-10-2.5-14 0" />,
  },
];
