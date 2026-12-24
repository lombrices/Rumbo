import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OptionQuiz } from "@/components/lesson/option-quiz";
import styles from "@/components/lesson/lesson.module.css";
import { getCurrentUser } from "@/lib/auth";
import { getQuizLesson } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "Lección · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/leccion/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user] = await Promise.all([getQuizLesson(continente), getCurrentUser()]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <OptionQuiz
      key={lesson.id}
      lesson={lesson}
      saveProgress={user !== null}
      homeHref="/"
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
