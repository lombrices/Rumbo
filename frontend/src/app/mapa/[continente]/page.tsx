import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/lesson/lesson.module.css";
import { getCurrentUser } from "@/lib/auth";
import { getMapLesson } from "@/lib/lessons";
import { getContinentMap } from "@/lib/map";
import { MapQuiz } from "./map-quiz";

export const metadata: Metadata = {
  title: "Mapa · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/mapa/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, map, user] = await Promise.all([
    getMapLesson(continente),
    getContinentMap(continente),
    getCurrentUser(),
  ]);
  if (!lesson || !map) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <MapQuiz
      key={lesson.id}
      lesson={lesson}
      map={map}
      saveProgress={user !== null}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/mapa/[continente]">) {
  return (
    <main className={styles.lessonPage}>
      <Suspense fallback={<p className={styles.status}>Preparando el mapa…</p>}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
