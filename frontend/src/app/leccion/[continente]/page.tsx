import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlaceholder } from "@/components/lesson/lesson-placeholder";
import { OptionQuiz } from "@/components/lesson/option-quiz";
import { getAtlas } from "@/lib/atlas";
import { getCurrentUser } from "@/lib/auth";
import { getQuizLesson } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "Lección · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/leccion/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user, atlas] = await Promise.all([
    getQuizLesson(continente),
    getCurrentUser(),
    getAtlas(),
  ]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <OptionQuiz
      key={lesson.id}
      lesson={lesson}
      countries={atlas.filter((c) => c.continentCode === lesson.continent.code)}
      saveProgress={user !== null}
      homeHref={`/?modo=trivia&continente=${lesson.continent.code}`}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/leccion/[continente]">) {
  return (
    <main>
      <Suspense fallback={<LessonPlaceholder />}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
