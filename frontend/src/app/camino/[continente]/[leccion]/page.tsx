import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lesson/lesson-player";
import styles from "@/components/lesson/lesson.module.css";
import { getCurrentUser } from "@/lib/auth";
import { getPathLesson } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "Lección · Rumbo",
};

type Params = PageProps<"/camino/[continente]/[leccion]">["params"];

async function Lesson({ params }: { params: Params }) {
  const { continente, leccion } = await params;
  const [lesson, user] = await Promise.all([getPathLesson(leccion), getCurrentUser()]);
  // Bloqueada: de vuelta al camino, donde se ve cuál sigue.
  if (lesson === "locked") redirect(`/camino/${continente}`);
  if (!lesson || lesson.continent.code !== continente) notFound();
  // La key reinicia el juego cuando llega una partida nueva ("Repetir lección").
  return <LessonPlayer key={lesson.id} lesson={lesson} saveProgress={user !== null} />;
}

/** Una lección del camino: elegir o escribir la capital. */
export default function PathLessonPage({ params }: PageProps<"/camino/[continente]/[leccion]">) {
  return (
    <main className={styles.lessonPage}>
      <Suspense fallback={<p className={styles.status}>Preparando la lección…</p>}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
