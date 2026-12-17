import { TabVang } from "@/components/vang/TabVang";

export default function BoCucVang({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TabVang />
      {children}
    </>
  );
}
