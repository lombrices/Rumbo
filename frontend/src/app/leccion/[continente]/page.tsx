import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser, googleLoginUrl } from "@/lib/auth";
import { getQuizLesson } from "@/lib/lessons";
import styles from "../leccion.module.css";
import { Quiz } from "./quiz";

export const metadata: Metadata = {
  title: "Lección · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/leccion/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user] = await Promise.all([getQuizLesson(continente), getCurrentUser()]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <Quiz
      key={lesson.id}
      lesson={lesson}
      saveProgress={user !== null}
      loginUrl={googleLoginUrl()}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/leccion/[continente]">) {
  return (
    <main className={styles.lessonPage}>
      <Suspense fallback={<p className={styles.status}>Preparando la lección…</p>}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
