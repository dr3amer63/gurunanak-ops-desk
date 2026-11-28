import { OpsProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";

export default function DeskLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <OpsProvider>
      <Shell>{children}</Shell>
    </OpsProvider>
  );
}
