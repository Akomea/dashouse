import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/adopt",
    ["Katzenadoption in Wien | Das House", "Adoptionsantrag für gerettete Katzen online stellen oder als PDF herunterladen."],
    ["Apply to adopt a rescue cat in Vienna | Das House", "Learn how to apply for cat adoption in Vienna. Complete the application online or download the form for our team to review."],
  );
}

export default function AdoptLayout({ children }: { children: React.ReactNode }) {
  return children;
}
