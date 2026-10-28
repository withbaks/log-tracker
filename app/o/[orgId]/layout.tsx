import { OrgShell } from "@/components/org-shell";

export default async function OrganizationLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  return (
    <div className="h-full min-h-0 w-full">
      <OrgShell organizationId={orgId}>{children}</OrgShell>
    </div>
  );
}
