import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/lesson/lesson.module.css";
import { getCurrentUser } from "@/lib/auth";
import { getWriteLesson } from "@/lib/lessons";
import { WriteQuiz } from "./write-quiz";

export const metadata: Metadata = {
  title: "Escribir · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/escribir/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user] = await Promise.all([getWriteLesson(continente), getCurrentUser()]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <WriteQuiz
      key={lesson.id}
      lesson={lesson}
      saveProgress={user !== null}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/escribir/[continente]">) {
  return (
    <main className={styles.lessonPage}>
      <Suspense fallback={<p className={styles.status}>Preparando la lección…</p>}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
