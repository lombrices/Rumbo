import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlaceholder } from "@/components/lesson/lesson-placeholder";
import { getAtlas } from "@/lib/atlas";
import { getCurrentUser } from "@/lib/auth";
import { getWriteLesson } from "@/lib/lessons";
import { WriteQuiz } from "./write-quiz";

export const metadata: Metadata = {
  title: "Escribir · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/escribir/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user, atlas] = await Promise.all([
    getWriteLesson(continente),
    getCurrentUser(),
    getAtlas(),
  ]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <WriteQuiz
      key={lesson.id}
      lesson={lesson}
      countries={atlas.filter((c) => c.continentCode === lesson.continent.code)}
      saveProgress={user !== null}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/escribir/[continente]">) {
  return (
    <main>
      <Suspense fallback={<LessonPlaceholder />}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
