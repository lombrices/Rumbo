import Link from "next/link";
import buttons from "@/components/button.module.css";
import { SheetPage } from "@/components/sheet-page";

/** Cualquier dirección que no existe, incluido un continente mal escrito. */
export default function NotFound() {
  return (
    <SheetPage title="No encontramos esta página" lead="Puede que la dirección esté mal escrita.">
      <title>Página no encontrada · Rumbo</title>
      <Link href="/" className={buttons.primary}>
        Volver al inicio
      </Link>
    </SheetPage>
  );
}
