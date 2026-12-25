import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonPlaceholder } from "@/components/lesson/lesson-placeholder";
import { getAtlas } from "@/lib/atlas";
import { getCurrentUser } from "@/lib/auth";
import { getMapLesson } from "@/lib/lessons";
import { MapQuiz } from "./map-quiz";

export const metadata: Metadata = {
  title: "Mapa · Rumbo",
};

async function Lesson({ params }: { params: PageProps<"/mapa/[continente]">["params"] }) {
  const { continente } = await params;
  const [lesson, user, atlas] = await Promise.all([
    getMapLesson(continente),
    getCurrentUser(),
    getAtlas(),
  ]);
  if (!lesson) notFound();
  // La key reinicia el juego cuando llega una lección nueva ("Jugar otra vez").
  return (
    <MapQuiz
      key={lesson.id}
      lesson={lesson}
      countries={atlas.filter((c) => c.continentCode === lesson.continent.code)}
      saveProgress={user !== null}
    />
  );
}

export default function LessonPage({ params }: PageProps<"/mapa/[continente]">) {
  return (
    <main>
      <Suspense fallback={<LessonPlaceholder />}>
        <Lesson params={params} />
      </Suspense>
    </main>
  );
}
