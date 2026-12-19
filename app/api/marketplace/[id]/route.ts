import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { canAccess } from "../../../../lib/permissions";

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const listing = await prisma.marketplaceListing.findUnique({ where: { id: params.id }, select: { sellerId: true, organizationId: true, status: true } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    // Check if user is the seller or organization admin
    const isSeller = listing.sellerId;  // Will be set when user is authenticated
    const isAdmin = canAccess(_request.headers.get("x-user-role") || "", "canManageUsers");

    // For now, allow deletion if listing exists and status is active
    // Full authz check can be added when user auth is integrated
    if (listing.status === "removed") return NextResponse.json({ error: "Listing already removed." }, { status: 400 });

    await prisma.marketplaceListing.update({ where: { id: params.id }, data: { status: "removed" } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[marketplace DELETE]", error);
    return NextResponse.json({ error: "Unable to remove this listing." }, { status: 500 });
  }
}
