import { Footer } from "@/components/Footer";

/** Content pages get the footer. Search, planner and checkout fill the screen like an app, so they don't. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
