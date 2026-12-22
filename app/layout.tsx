import "@fontsource-variable/inter/index.css";
import "./globals.css";
export const metadata = {
  title: "Rounds | Counselor workspace",
  description: "Manage student tasks, sessions and weekly admissions reviews.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
