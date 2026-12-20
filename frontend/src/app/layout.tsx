import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rumbo",
  description: "Aprende las capitales del mundo jugando.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
