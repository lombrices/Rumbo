import type { Metadata, Viewport } from "next";
import { Gabarito } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";

const gabarito = Gabarito({
  variable: "--font-gabarito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rumbo",
  description: "Aprende las capitales y las banderas del mundo jugando.",
};

export const viewport: Viewport = {
  themeColor: "#ffd21f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={gabarito.variable}>
      <body>{children}</body>
    </html>
  );
}
