/**
 * Curación manual de los 197 países de Rumbo.
 *
 * Los datos base (códigos ISO, nombre en español, coordenadas, área) vienen de
 * mledoze/countries (paquete `world-countries`, ODbL 1.0). Aquí se fija lo que
 * la fuente no trae o trae en inglés:
 *   - capitales en español y variantes aceptadas al escribir,
 *   - región de juego (las futuras unidades del camino),
 *   - nombres en español (comunes y oficiales) corregidos según la RAE / Fundéu.
 *
 * Formato de `capitals`: capitales separadas por ";" (la primera es la
 * principal) y, en cada una, el nombre seguido de variantes tras "|",
 * separadas por ",". Ejemplo: "Daca|Dhaka,Dacca".
 * El nombre en inglés de la fuente se añade solo como variante si difiere.
 */

export interface ContinentDef {
  code: string;
  name: string;
}

export interface RegionDef {
  code: string;
  continent: string;
  name: string;
}

export interface CountryCuration {
  region: string;
  capitals: string;
  name?: string;
  officialName?: string;
}

export const CONTINENTS: ContinentDef[] = [
  { code: 'europa', name: 'Europa' },
  { code: 'america', name: 'América' },
  { code: 'asia', name: 'Asia' },
  { code: 'africa', name: 'África' },
  { code: 'oceania', name: 'Oceanía' },
];

export const REGIONS: RegionDef[] = [
  { code: 'europa-norte', continent: 'europa', name: 'Norte de Europa' },
  { code: 'europa-occidental', continent: 'europa', name: 'Europa Occidental' },
  { code: 'europa-sur', continent: 'europa', name: 'Europa del Sur' },
  {
    code: 'europa-central-este',
    continent: 'europa',
    name: 'Europa Central y del Este',
  },
  { code: 'balcanes', continent: 'europa', name: 'Balcanes' },
  {
    code: 'norteamerica-centroamerica',
    continent: 'america',
    name: 'Norteamérica y Centroamérica',
  },
  { code: 'caribe', continent: 'america', name: 'Caribe' },
  { code: 'sudamerica', continent: 'america', name: 'Sudamérica' },
  { code: 'oriente-medio', continent: 'asia', name: 'Oriente Medio' },
  {
    code: 'caucaso-asia-central',
    continent: 'asia',
    name: 'Cáucaso y Asia Central',
  },
  { code: 'asia-sur', continent: 'asia', name: 'Asia del Sur' },
  { code: 'asia-oriental', continent: 'asia', name: 'Asia Oriental' },
  { code: 'sudeste-asiatico', continent: 'asia', name: 'Sudeste Asiático' },
  { code: 'africa-norte', continent: 'africa', name: 'Norte de África' },
  { code: 'africa-occidental', continent: 'africa', name: 'África Occidental' },
  { code: 'africa-central', continent: 'africa', name: 'África Central' },
  { code: 'africa-oriental', continent: 'africa', name: 'África Oriental' },
  { code: 'africa-austral', continent: 'africa', name: 'África Austral' },
  {
    code: 'australia-melanesia',
    continent: 'oceania',
    name: 'Australia y Melanesia',
  },
  {
    code: 'micronesia-polinesia',
    continent: 'oceania',
    name: 'Micronesia y Polinesia',
  },
];

/** Países fuera de la ONU que entran en el MVP (además de los 193 miembros y el Vaticano). */
export const EXTRA_COUNTRIES = ['VAT', 'PSE', 'UNK', 'TWN'];

export const COUNTRIES: Record<string, CountryCuration> = {
  // Norte de Europa
  DNK: { region: 'europa-norte', capitals: 'Copenhague|Copenhagen,Kobenhavn' },
  EST: { region: 'europa-norte', capitals: 'Tallin|Tallinn' },
  FIN: { region: 'europa-norte', capitals: 'Helsinki|Helsingfors' },
  GBR: { region: 'europa-norte', capitals: 'Londres|London' },
  IRL: { region: 'europa-norte', capitals: 'Dublín|Dublin' },
  ISL: { region: 'europa-norte', capitals: 'Reikiavik|Reykjavik,Reikiavic' },
  LTU: { region: 'europa-norte', capitals: 'Vilna|Vilnius' },
  LVA: { region: 'europa-norte', capitals: 'Riga' },
  NOR: { region: 'europa-norte', capitals: 'Oslo' },
  SWE: { region: 'europa-norte', capitals: 'Estocolmo|Stockholm' },

  // Europa Occidental
  BEL: { region: 'europa-occidental', capitals: 'Bruselas|Brussels,Bruxelles' },
  CHE: { region: 'europa-occidental', capitals: 'Berna|Bern,Berne' },
  DEU: { region: 'europa-occidental', capitals: 'Berlín|Berlin' },
  FRA: {
    region: 'europa-occidental',
    officialName: 'República Francesa',
    capitals: 'París|Paris',
  },
  LIE: { region: 'europa-occidental', capitals: 'Vaduz' },
  LUX: { region: 'europa-occidental', capitals: 'Luxemburgo|Luxembourg' },
  MCO: { region: 'europa-occidental', capitals: 'Mónaco|Monaco' },
  NLD: { region: 'europa-occidental', capitals: 'Ámsterdam|Amsterdam' },

  // Europa del Sur
  AND: { region: 'europa-sur', capitals: 'Andorra la Vieja|Andorra la Vella' },
  CYP: { region: 'europa-sur', capitals: 'Nicosia' },
  ESP: { region: 'europa-sur', capitals: 'Madrid' },
  GRC: { region: 'europa-sur', capitals: 'Atenas|Athens' },
  ITA: { region: 'europa-sur', capitals: 'Roma|Rome' },
  MLT: { region: 'europa-sur', capitals: 'La Valeta|Valletta,Valeta' },
  PRT: { region: 'europa-sur', capitals: 'Lisboa|Lisbon' },
  SMR: {
    region: 'europa-sur',
    capitals: 'San Marino|Ciudad de San Marino',
  },
  VAT: {
    region: 'europa-sur',
    name: 'Vaticano',
    capitals: 'Ciudad del Vaticano|Vaticano',
  },

  // Europa Central y del Este
  AUT: { region: 'europa-central-este', capitals: 'Viena|Vienna,Wien' },
  BLR: { region: 'europa-central-este', capitals: 'Minsk' },
  CZE: { region: 'europa-central-este', capitals: 'Praga|Prague,Praha' },
  HUN: { region: 'europa-central-este', capitals: 'Budapest' },
  MDA: {
    region: 'europa-central-este',
    capitals: 'Chisináu|Chisinau,Kishinev,Chisinao',
  },
  POL: { region: 'europa-central-este', capitals: 'Varsovia|Warsaw,Warszawa' },
  RUS: { region: 'europa-central-este', capitals: 'Moscú|Moscow,Moskva' },
  SVK: { region: 'europa-central-este', capitals: 'Bratislava' },
  SVN: { region: 'europa-central-este', capitals: 'Liubliana|Ljubljana' },
  UKR: { region: 'europa-central-este', capitals: 'Kiev|Kyiv,Kyev' },

  // Balcanes
  ALB: { region: 'balcanes', capitals: 'Tirana' },
  BGR: { region: 'balcanes', capitals: 'Sofía|Sofia' },
  BIH: { region: 'balcanes', capitals: 'Sarajevo' },
  HRV: { region: 'balcanes', capitals: 'Zagreb' },
  MKD: { region: 'balcanes', capitals: 'Skopie|Skopje' },
  MNE: { region: 'balcanes', capitals: 'Podgorica' },
  ROU: { region: 'balcanes', capitals: 'Bucarest|Bucharest,Bucuresti' },
  SRB: { region: 'balcanes', capitals: 'Belgrado|Belgrade,Beograd' },
  UNK: { region: 'balcanes', capitals: 'Pristina|Prishtina,Prístina' },

  // Norteamérica y Centroamérica
  BLZ: { region: 'norteamerica-centroamerica', capitals: 'Belmopán' },
  CAN: { region: 'norteamerica-centroamerica', capitals: 'Ottawa|Otawa' },
  CRI: { region: 'norteamerica-centroamerica', capitals: 'San José' },
  GTM: {
    region: 'norteamerica-centroamerica',
    capitals: 'Ciudad de Guatemala|Guatemala',
  },
  HND: { region: 'norteamerica-centroamerica', capitals: 'Tegucigalpa' },
  MEX: {
    region: 'norteamerica-centroamerica',
    capitals: 'Ciudad de México|México,CDMX,México D.F.',
  },
  NIC: { region: 'norteamerica-centroamerica', capitals: 'Managua' },
  PAN: {
    region: 'norteamerica-centroamerica',
    capitals: 'Ciudad de Panamá|Panamá',
  },
  SLV: { region: 'norteamerica-centroamerica', capitals: 'San Salvador' },
  USA: {
    region: 'norteamerica-centroamerica',
    capitals: 'Washington D. C.|Washington,Washington DC',
  },

  // Caribe
  ATG: { region: 'caribe', capitals: "Saint John's|St. John's" },
  BHS: { region: 'caribe', capitals: 'Nasáu|Nassau' },
  BRB: { region: 'caribe', capitals: 'Bridgetown' },
  CUB: { region: 'caribe', capitals: 'La Habana|Habana,Havana' },
  DMA: { region: 'caribe', capitals: 'Roseau' },
  DOM: { region: 'caribe', capitals: 'Santo Domingo' },
  GRD: {
    region: 'caribe',
    name: 'Granada',
    capitals: "Saint George's|St. George's",
  },
  HTI: { region: 'caribe', capitals: 'Puerto Príncipe|Port-au-Prince' },
  JAM: { region: 'caribe', capitals: 'Kingston' },
  KNA: { region: 'caribe', capitals: 'Basseterre' },
  LCA: { region: 'caribe', capitals: 'Castries' },
  TTO: { region: 'caribe', capitals: 'Puerto España|Port of Spain' },
  VCT: { region: 'caribe', capitals: 'Kingstown' },

  // Sudamérica
  ARG: { region: 'sudamerica', capitals: 'Buenos Aires' },
  BOL: { region: 'sudamerica', capitals: 'Sucre;La Paz' },
  BRA: { region: 'sudamerica', capitals: 'Brasilia' },
  CHL: { region: 'sudamerica', capitals: 'Santiago|Santiago de Chile' },
  COL: { region: 'sudamerica', capitals: 'Bogotá|Santa Fe de Bogotá' },
  ECU: { region: 'sudamerica', capitals: 'Quito' },
  GUY: { region: 'sudamerica', capitals: 'Georgetown' },
  PER: { region: 'sudamerica', capitals: 'Lima' },
  PRY: { region: 'sudamerica', capitals: 'Asunción' },
  SUR: { region: 'sudamerica', capitals: 'Paramaribo' },
  URY: { region: 'sudamerica', capitals: 'Montevideo' },
  VEN: { region: 'sudamerica', capitals: 'Caracas' },

  // Oriente Medio
  ARE: { region: 'oriente-medio', capitals: 'Abu Dabi|Abu Dhabi' },
  BHR: { region: 'oriente-medio', name: 'Baréin', capitals: 'Manama' },
  IRQ: { region: 'oriente-medio', capitals: 'Bagdad|Baghdad' },
  ISR: { region: 'oriente-medio', capitals: 'Jerusalén|Jerusalem' },
  JOR: { region: 'oriente-medio', capitals: 'Amán|Amman' },
  KWT: { region: 'oriente-medio', capitals: 'Kuwait|Ciudad de Kuwait' },
  LBN: { region: 'oriente-medio', capitals: 'Beirut' },
  OMN: { region: 'oriente-medio', capitals: 'Mascate|Muscat' },
  PSE: {
    region: 'oriente-medio',
    capitals:
      'Jerusalén Este|Jerusalén Oriental,East Jerusalem;Ramala|Ramallah',
  },
  QAT: { region: 'oriente-medio', capitals: 'Doha' },
  SAU: { region: 'oriente-medio', capitals: 'Riad|Riyadh,Riyad' },
  SYR: { region: 'oriente-medio', capitals: 'Damasco|Damascus' },
  TUR: { region: 'oriente-medio', capitals: 'Ankara' },
  YEM: { region: 'oriente-medio', capitals: "Saná|Sanaa,Sana'a" },

  // Cáucaso y Asia Central
  ARM: { region: 'caucaso-asia-central', capitals: 'Ereván|Yerevan' },
  AZE: { region: 'caucaso-asia-central', capitals: 'Bakú|Baku' },
  GEO: { region: 'caucaso-asia-central', capitals: 'Tiflis|Tbilisi' },
  KAZ: {
    region: 'caucaso-asia-central',
    capitals: 'Astaná|Astana,Nur-Sultán',
  },
  KGZ: {
    region: 'caucaso-asia-central',
    name: 'Kirguistán',
    capitals: 'Biskek|Bishkek',
  },
  TJK: { region: 'caucaso-asia-central', capitals: 'Dusambé|Dushanbe' },
  TKM: { region: 'caucaso-asia-central', capitals: 'Asjabad|Ashgabat' },
  UZB: { region: 'caucaso-asia-central', capitals: 'Taskent|Tashkent' },

  // Asia del Sur
  AFG: { region: 'asia-sur', capitals: 'Kabul' },
  BGD: {
    region: 'asia-sur',
    name: 'Bangladés',
    capitals: 'Daca|Dhaka,Dacca',
  },
  BTN: { region: 'asia-sur', capitals: 'Timbu|Thimphu,Thimbu' },
  IND: { region: 'asia-sur', capitals: 'Nueva Delhi|Delhi,New Delhi' },
  IRN: { region: 'asia-sur', name: 'Irán', capitals: 'Teherán|Tehran' },
  LKA: {
    region: 'asia-sur',
    capitals: 'Sri Jayawardenepura Kotte|Kotte;Colombo',
  },
  MDV: { region: 'asia-sur', capitals: 'Malé' },
  NPL: { region: 'asia-sur', capitals: 'Katmandú|Kathmandu' },
  PAK: { region: 'asia-sur', capitals: 'Islamabad' },

  // Asia Oriental
  CHN: { region: 'asia-oriental', capitals: 'Pekín|Beijing,Beiying' },
  JPN: { region: 'asia-oriental', capitals: 'Tokio|Tokyo' },
  KOR: { region: 'asia-oriental', capitals: 'Seúl|Seoul' },
  MNG: {
    region: 'asia-oriental',
    capitals: 'Ulán Bator|Ulaanbaatar,Ulan Bator',
  },
  PRK: { region: 'asia-oriental', capitals: 'Pionyang|Pyongyang' },
  TWN: { region: 'asia-oriental', capitals: 'Taipéi|Taipei' },

  // Sudeste Asiático
  BRN: { region: 'sudeste-asiatico', capitals: 'Bandar Seri Begawan' },
  IDN: { region: 'sudeste-asiatico', capitals: 'Yakarta|Jakarta' },
  KHM: { region: 'sudeste-asiatico', capitals: 'Nom Pen|Phnom Penh' },
  LAO: { region: 'sudeste-asiatico', capitals: 'Vientián|Vientiane' },
  MMR: {
    region: 'sudeste-asiatico',
    capitals: 'Naipyidó|Naypyidaw,Nay Pyi Taw',
  },
  MYS: { region: 'sudeste-asiatico', capitals: 'Kuala Lumpur' },
  PHL: { region: 'sudeste-asiatico', capitals: 'Manila' },
  SGP: { region: 'sudeste-asiatico', capitals: 'Singapur|Singapore' },
  THA: { region: 'sudeste-asiatico', capitals: 'Bangkok|Bangkoc' },
  TLS: { region: 'sudeste-asiatico', capitals: 'Dili' },
  VNM: { region: 'sudeste-asiatico', capitals: 'Hanói|Hanoi' },

  // Norte de África
  DZA: { region: 'africa-norte', capitals: 'Argel|Algiers' },
  EGY: { region: 'africa-norte', capitals: 'El Cairo|Cairo' },
  LBY: { region: 'africa-norte', capitals: 'Trípoli' },
  MAR: { region: 'africa-norte', capitals: 'Rabat' },
  SDN: { region: 'africa-norte', capitals: 'Jartum|Khartoum' },
  TUN: { region: 'africa-norte', capitals: 'Túnez|Tunis' },

  // África Occidental
  BEN: { region: 'africa-occidental', capitals: 'Porto Novo|Porto-Novo' },
  BFA: { region: 'africa-occidental', capitals: 'Uagadugú|Ouagadougou' },
  CIV: { region: 'africa-occidental', capitals: 'Yamusukro|Yamoussoukro' },
  CPV: { region: 'africa-occidental', capitals: 'Praia' },
  GHA: { region: 'africa-occidental', capitals: 'Acra|Accra' },
  GIN: { region: 'africa-occidental', capitals: 'Conakri|Conakry' },
  GMB: { region: 'africa-occidental', capitals: 'Banjul' },
  GNB: { region: 'africa-occidental', capitals: 'Bisáu|Bissau' },
  LBR: { region: 'africa-occidental', capitals: 'Monrovia' },
  MLI: { region: 'africa-occidental', name: 'Malí', capitals: 'Bamako' },
  MRT: { region: 'africa-occidental', capitals: 'Nuakchot|Nouakchott' },
  NER: { region: 'africa-occidental', capitals: 'Niamey' },
  NGA: { region: 'africa-occidental', capitals: 'Abuya|Abuja' },
  SEN: { region: 'africa-occidental', capitals: 'Dakar' },
  SLE: {
    region: 'africa-occidental',
    name: 'Sierra Leona',
    capitals: 'Freetown',
  },
  TGO: { region: 'africa-occidental', capitals: 'Lomé' },

  // África Central
  AGO: { region: 'africa-central', capitals: 'Luanda' },
  CAF: { region: 'africa-central', capitals: 'Bangui' },
  CMR: { region: 'africa-central', capitals: 'Yaundé|Yaoundé' },
  COD: {
    region: 'africa-central',
    name: 'República Democrática del Congo',
    capitals: 'Kinsasa|Kinshasa',
  },
  COG: {
    region: 'africa-central',
    name: 'República del Congo',
    capitals: 'Brazzaville',
  },
  GAB: { region: 'africa-central', capitals: 'Libreville' },
  GNQ: { region: 'africa-central', capitals: 'Malabo' },
  STP: { region: 'africa-central', capitals: 'Santo Tomé|São Tomé' },
  TCD: { region: 'africa-central', capitals: "Yamena|N'Djamena" },

  // África Oriental
  BDI: { region: 'africa-oriental', capitals: 'Gitega' },
  COM: { region: 'africa-oriental', capitals: 'Moroni' },
  DJI: {
    region: 'africa-oriental',
    name: 'Yibuti',
    capitals: 'Yibuti|Djibouti,Ciudad de Yibuti',
  },
  ERI: { region: 'africa-oriental', capitals: 'Asmara' },
  ETH: {
    region: 'africa-oriental',
    capitals: 'Adís Abeba|Addis Abeba,Addis Ababa',
  },
  KEN: { region: 'africa-oriental', capitals: 'Nairobi' },
  MDG: { region: 'africa-oriental', capitals: 'Antananarivo' },
  MUS: { region: 'africa-oriental', capitals: 'Port Louis|Puerto Luis' },
  RWA: { region: 'africa-oriental', capitals: 'Kigali' },
  SOM: { region: 'africa-oriental', capitals: 'Mogadiscio|Mogadishu' },
  SSD: { region: 'africa-oriental', capitals: 'Yuba|Juba' },
  SYC: { region: 'africa-oriental', capitals: 'Victoria' },
  TZA: { region: 'africa-oriental', capitals: 'Dodoma' },
  UGA: { region: 'africa-oriental', capitals: 'Kampala' },

  // África Austral
  BWA: { region: 'africa-austral', name: 'Botsuana', capitals: 'Gaborone' },
  LSO: { region: 'africa-austral', capitals: 'Maseru' },
  MOZ: { region: 'africa-austral', capitals: 'Maputo' },
  MWI: {
    region: 'africa-austral',
    name: 'Malaui',
    capitals: 'Lilongüe|Lilongwe',
  },
  NAM: { region: 'africa-austral', capitals: 'Windhoek' },
  SWZ: {
    region: 'africa-austral',
    name: 'Esuatini',
    officialName: 'Reino de Esuatini',
    capitals: 'Mbabane;Lobamba',
  },
  ZAF: {
    region: 'africa-austral',
    capitals: 'Pretoria;Ciudad del Cabo|Cape Town;Bloemfontein',
  },
  ZMB: { region: 'africa-austral', capitals: 'Lusaka' },
  ZWE: { region: 'africa-austral', capitals: 'Harare' },

  // Australia y Melanesia
  AUS: { region: 'australia-melanesia', capitals: 'Canberra' },
  FJI: { region: 'australia-melanesia', capitals: 'Suva' },
  NZL: {
    region: 'australia-melanesia',
    officialName: 'Nueva Zelanda',
    capitals: 'Wellington',
  },
  PNG: { region: 'australia-melanesia', capitals: 'Port Moresby' },
  SLB: {
    region: 'australia-melanesia',
    officialName: 'Islas Salomón',
    capitals: 'Honiara',
  },
  VUT: { region: 'australia-melanesia', capitals: 'Port Vila' },

  // Micronesia y Polinesia
  FSM: { region: 'micronesia-polinesia', capitals: 'Palikir' },
  KIR: {
    region: 'micronesia-polinesia',
    officialName: 'República de Kiribati',
    capitals: 'Tarawa Sur|South Tarawa,Tarawa',
  },
  MHL: { region: 'micronesia-polinesia', capitals: 'Majuro' },
  NRU: { region: 'micronesia-polinesia', capitals: 'Yaren' },
  PLW: {
    region: 'micronesia-polinesia',
    name: 'Palaos',
    capitals: 'Ngerulmud',
  },
  TON: { region: 'micronesia-polinesia', capitals: "Nukualofa|Nuku'alofa" },
  TUV: { region: 'micronesia-polinesia', capitals: 'Funafuti' },
  WSM: { region: 'micronesia-polinesia', capitals: 'Apia' },
};
