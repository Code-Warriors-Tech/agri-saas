import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/api-auth";
import { canAccess } from "../../../../lib/permissions";
import { prisma } from "../../../../lib/prisma";

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const listing = await prisma.marketplaceListing.findUnique({ where: { id: params.id }, select: { sellerId: true, organizationId: true } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    const organizationAdmin = canAccess(auth.user!.role, "canManageUsers") && listing.organizationId === auth.user!.organizationId;
    if (listing.sellerId !== auth.user!.id && !organizationAdmin) return NextResponse.json({ error: "You can only remove your own listings." }, { status: 403 });
    await prisma.marketplaceListing.update({ where: { id: params.id }, data: { status: "removed" } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[marketplace DELETE]", error);
    return NextResponse.json({ error: "Unable to remove this listing." }, { status: 500 });
  }
}
