import type { Metadata } from "next";
import { Suspense } from "react";
import { SheetPage } from "@/components/sheet-page";
import { getCountries } from "@/lib/countries";
import { CountryReview } from "./country-review";
import styles from "./paises.module.css";

export const metadata: Metadata = {
  title: "Países · Rumbo",
};

async function CountriesSection() {
  const countries = await getCountries();
  return <CountryReview countries={countries} />;
}

export default function CountriesPage() {
  return (
    <SheetPage
      title="Países y capitales"
      lead="Lista completa para revisar los datos del juego: capitales en español, variantes que se aceptan al escribir, región y si el país tiene forma en el mapa."
      wide
    >
      <Suspense fallback={<p className={styles.status}>Cargando países…</p>}>
        <CountriesSection />
      </Suspense>

      <footer className={styles.footer}>
        Datos de países:{" "}
        <a href="https://github.com/mledoze/countries">mledoze/countries</a> (ODbL
        1.0). Mapas: <a href="https://github.com/topojson/world-atlas">world-atlas</a>{" "}
        con datos de Natural Earth. Banderas:{" "}
        <a href="https://github.com/lipis/flag-icons">flag-icons</a> (MIT).
      </footer>
    </SheetPage>
  );
}
