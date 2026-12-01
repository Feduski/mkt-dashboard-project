import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Panel de agencia",
  description: "Reportes, presupuestos y seguimiento de clientes en un solo lugar",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
