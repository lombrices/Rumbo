import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lesson/lesson-player";
import styles from "@/components/lesson/lesson.module.css";
import { getCurrentUser } from "@/lib/auth";
import { getReviewLesson } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "Repaso · Rumbo",
};

async function Review({ params }: { params: PageProps<"/repaso/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user] = await Promise.all([getReviewLesson(continente), getCurrentUser()]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Repasar otra vez").
  return <LessonPlayer key={lesson.id} lesson={lesson} saveProgress={user !== null} />;
}

/** Repaso de un continente: lo que toca repasar según la repetición inteligente. */
export default function ReviewPage({ params }: PageProps<"/repaso/[continente]">) {
  return (
    <main className={styles.lessonPage}>
      <Suspense fallback={<p className={styles.status}>Preparando el repaso…</p>}>
        <Review params={params} />
      </Suspense>
    </main>
  );
}
