import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import { getCurrentUser } from "@/lib/auth";
import { getPath, type PathLesson } from "@/lib/lessons";
import styles from "./camino.module.css";

export const metadata: Metadata = {
  title: "Camino · Rumbo",
};

type Params = PageProps<"/camino/[continente]">["params"];

/** Desplazamiento horizontal de cada lección, para que el camino serpentee. */
const ZIGZAG = [0, 44, 66, 44, 0, -44, -66, -44];

async function PathView({ params }: { params: Params }) {
  const { continente } = await params;
  const [path, user] = await Promise.all([getPath(continente), getCurrentUser()]);
  if (!path) notFound();

  let index = 0;
  return (
    <>
      <header className={styles.hero}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.back}>
            ← Continentes
          </Link>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
        <div className={styles.heroText}>
          <h1>{path.continent.name}</h1>
          {user ? (
            <p>
              {path.completedCount} de {path.lessonCount} lecciones terminadas
            </p>
          ) : (
            <p>{path.lessonCount} lecciones</p>
          )}
        </div>
        {path.reviewsDue > 0 && (
          <Link href={`/repaso/${path.continent.code}`} className={styles.reviewButton}>
            Repasar ({path.reviewsDue} {path.reviewsDue === 1 ? "capital" : "capitales"})
          </Link>
        )}
      </header>

      <div className={styles.content}>
        {!user && (
          <p className={styles.guestNotice}>
            Puedes jugar cualquier lección, pero tu avance no se guarda.{" "}
            <Link href="/entrar">Inicia sesión</Link> para seguir el camino en orden y repasar lo
            que fallas.
          </p>
        )}

        {path.units.map((unit, unitIndex) => (
          <section key={unit.code} className={styles.unit} aria-labelledby={`unidad-${unit.code}`}>
            <header className={styles.unitHeader}>
              <p className={styles.unitNumber}>Unidad {unitIndex + 1}</p>
              <h2 id={`unidad-${unit.code}`}>{unit.name}</h2>
            </header>
            <ol className={styles.lessons}>
              {unit.lessons.map((lesson) => (
                <li
                  key={lesson.key}
                  className={styles.lessonItem}
                  style={{ transform: `translateX(${ZIGZAG[index++ % ZIGZAG.length]}px)` }}
                >
                  <LessonNode lesson={lesson} continentCode={path.continent.code} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

const STATUS_LABEL: Record<PathLesson["status"], string> = {
  completed: "terminada",
  current: "la que sigue",
  available: "disponible",
  locked: "bloqueada: termina la anterior",
};

function LessonNode({ lesson, continentCode }: { lesson: PathLesson; continentCode: string }) {
  const icon = lesson.status === "completed" ? "✓" : lesson.kind === "escribir" ? "✎" : "☰";
  const statusClass = styles[`node_${lesson.status}`];
  const label = `${lesson.title}, ${STATUS_LABEL[lesson.status]}. Países: ${lesson.countries
    .map((c) => c.name)
    .join(", ")}`;
  const body = (
    <>
      {lesson.status === "current" && <span className={styles.startBubble}>Empezar</span>}
      <span className={`${styles.node} ${statusClass}`} aria-hidden>
        {lesson.status === "locked" ? "🔒" : icon}
      </span>
      <span className={styles.nodeTitle}>{lesson.title}</span>
      <span className={styles.nodeFlags} aria-hidden>
        {lesson.countries.map((c) => (
          <span key={c.isoAlpha3} className={`fi fi-${c.flagCode}`} title={c.name} />
        ))}
      </span>
    </>
  );
  if (lesson.status === "locked") {
    return (
      <span className={styles.nodeLink} aria-disabled="true" aria-label={label} role="link">
        {body}
      </span>
    );
  }
  return (
    <Link
      href={`/camino/${continentCode}/${lesson.key}`}
      className={styles.nodeLink}
      aria-label={label}
    >
      {body}
    </Link>
  );
}

/** Camino de un continente: unidades por región y lecciones que se abren en orden. */
export default function PathPage({ params }: PageProps<"/camino/[continente]">) {
  return (
    <main>
      <Suspense fallback={<p className={styles.status}>Cargando el camino…</p>}>
        <PathView params={params} />
      </Suspense>
    </main>
  );
}
