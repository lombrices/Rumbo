"use client";

import { useMemo, useState } from "react";
import type { Country } from "@/lib/countries";
import styles from "./paises.module.css";

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function CountryReview({ countries }: { countries: Country[] }) {
  const [query, setQuery] = useState("");
  const [continent, setContinent] = useState("");

  const continents = useMemo(
    () => [...new Map(countries.map((c) => [c.continent.code, c.continent])).values()],
    [countries],
  );

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return countries.filter((c) => {
      if (continent && c.continent.code !== continent) return false;
      if (!q) return true;
      const haystack = [
        c.name,
        c.isoAlpha3,
        ...c.capitals.flatMap((k) => [k.name, ...k.acceptedVariants]),
      ];
      return haystack.some((text) => normalize(text).includes(q));
    });
  }, [countries, query, continent]);

  const regions = useMemo(() => {
    const groups = new Map<string, { name: string; continent: string; items: Country[] }>();
    for (const c of visible) {
      const group = groups.get(c.region.code) ?? {
        name: c.region.name,
        continent: c.continent.name,
        items: [],
      };
      group.items.push(c);
      groups.set(c.region.code, group);
    }
    return [...groups.entries()];
  }, [visible]);

  return (
    <>
      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Buscar país o capital"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={styles.search}
          aria-label="Buscar país o capital"
        />
        <select
          value={continent}
          onChange={(e) => setContinent(e.target.value)}
          className={styles.select}
          aria-label="Filtrar por continente"
        >
          <option value="">Todos los continentes</option>
          {continents.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <span className={styles.count}>
          {visible.length} de {countries.length} países
        </span>
      </div>

      {regions.map(([code, region]) => (
        <section key={code} className={styles.region}>
          <h2>
            {region.name} <span className={styles.regionMeta}>· {region.continent} · {region.items.length}</span>
          </h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>País</th>
                  <th>Capital</th>
                  <th>También se acepta</th>
                  <th>Mapa</th>
                  <th>ISO</th>
                </tr>
              </thead>
              <tbody>
                {region.items.map((c) => (
                  <tr key={c.isoAlpha3}>
                    <td>
                      <div className={styles.country}>
                        <span className={`fi fi-${c.flagCode} ${styles.flag}`} aria-hidden />
                        <div>
                          <strong>{c.name}</strong>
                          <div className={styles.official}>{c.officialName}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {c.capitals.map((k) => (
                        <div key={k.name}>
                          {k.name}
                          {!k.isPrimary && <span className={styles.badge}>otra capital</span>}
                        </div>
                      ))}
                    </td>
                    <td className={styles.variants}>
                      {c.capitals.flatMap((k) => k.acceptedVariants).join(", ") || "—"}
                    </td>
                    <td>{c.mapShapeId ? "Forma" : <span className={styles.badge}>Punto</span>}</td>
                    <td className={styles.iso}>{c.isoAlpha3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {visible.length === 0 && <p className={styles.status}>Ningún país coincide con la búsqueda.</p>}
    </>
  );
}
