import { useRef, useState } from "react";
import type { AtlasCountry } from "@/lib/atlas";
import { plain } from "@/lib/text";
import styles from "./progreso.module.css";

interface CountrySearchProps {
  countries: AtlasCountry[];
  onFind: (isoAlpha3: string) => void;
}

/** Busca un país por su nombre o su capital. Enter elige el primero que aparece. */
export function CountrySearch({ countries, onFind }: CountrySearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const found = findCountries(countries, query);

  function choose({ isoAlpha3 }: AtlasCountry) {
    setQuery("");
    // Esconde el teclado del teléfono, que tapa la ficha.
    inputRef.current?.blur();
    onFind(isoAlpha3);
  }

  return (
    <form
      role="search"
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        if (found.length > 0) choose(found[0]);
      }}
    >
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Buscar un país o su capital"
        placeholder="Buscar un país o su capital"
        autoComplete="off"
        enterKeyHint="search"
      />
      {plain(query) && (
        <ul className={styles.found} aria-live="polite">
          {found.map((country) => (
            <li key={country.isoAlpha3}>
              <button type="button" onClick={() => choose(country)}>
                {country.name}
              </button>
            </li>
          ))}
          {found.length === 0 && <li className={styles.notFound}>Ningún país coincide</li>}
        </ul>
      )}
    </form>
  );
}

/** Los 3 primeros en que alguna palabra empieza así; antes, los que empiezan así. */
function findCountries(countries: AtlasCountry[], query: string): AtlasCountry[] {
  const wanted = plain(query);
  if (!wanted) return [];
  const matches = (text: string) => ` ${plain(text)}`.includes(` ${wanted}`);
  const startsSo = (c: AtlasCountry) => Number(plain(c.name).startsWith(wanted));
  return countries
    .filter((c) => [c.name, c.capital, ...c.otherCapitals].some(matches))
    .sort((a, b) => startsSo(b) - startsSo(a))
    .slice(0, 3);
}
