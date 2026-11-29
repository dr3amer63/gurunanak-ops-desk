import { OpsDbProvider } from "@/lib/db/client";
import { Shell } from "@/components/Shell";

export default function DeskLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <OpsDbProvider>
      <Shell>{children}</Shell>
    </OpsDbProvider>
  );
}
