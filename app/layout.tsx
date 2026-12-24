import "@fontsource-variable/inter/index.css";
import "./globals.css";
import "./mobile.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
const title = "Waypoint | Admissions counselor workspace";
const description =
  "Prioritize applicants, track deadlines and follow-ups, and schedule advising sessions.";
const preview = "/screenshots/desktop-light.png";
const previewAlt = "Waypoint desktop dashboard with applicant priorities, schedule, and deadlines";

export const metadata = {
  metadataBase: new URL("https://waypoint-admissions-9cfdc3b.vercel.app"),
  title,
  description,
  openGraph: {
    type: "website",
    title,
    description,
    images: [{ url: preview, width: 1575, height: 1046, alt: previewAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [{ url: preview, alt: previewAlt }],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("rounds.theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}',
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
