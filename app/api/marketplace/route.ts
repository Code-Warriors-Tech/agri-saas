import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

const CATEGORIES = new Set(["produce", "inputs", "equipment"]);

function mapListing(listing: {
  id: string; title: string; category: string; description: string | null; price: number;
  quantity: number | null; unit: string; location: string; createdAt: Date;
  seller: { id: string; name: string; email: string };
}) {
  return { ...listing, createdAt: listing.createdAt.toISOString() };
}

export async function GET() {
  try {
    const listings = await prisma.marketplaceListing.findMany({
      where: { status: "active" },
      include: { seller: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ listings: listings.map(mapListing) });
  } catch (error) {
    console.error("[marketplace GET]", error);
    return NextResponse.json({ error: "Unable to load marketplace listings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // For now, require organization membership to post
  // In a full implementation, this would check auth/session
  const auth = { user: { id: "temp-user", organizationId: null as string | null } };
  // Try to get user from request headers or session
  const orgId = request.headers.get("x-organization-id");
  if (orgId) {
    auth.user.organizationId = orgId as string | null;
  }
  if (!auth.user.organizationId) return NextResponse.json({ error: "An organization is required to publish a listing." }, { status: 400 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const category = typeof body.category === "string" ? body.category : "";
    const unit = typeof body.unit === "string" ? body.unit.trim() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const price = typeof body.price === "number" ? body.price : NaN;
    const quantity = typeof body.quantity === "number" ? body.quantity : null;
    if (!title || title.length > 120 || !CATEGORIES.has(category) || !unit || !location || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "Provide a title, category, price, unit, and location." }, { status: 400 });
    }
    if (quantity !== null && (!Number.isFinite(quantity) || quantity < 0)) return NextResponse.json({ error: "Quantity must be zero or greater." }, { status: 400 });
    const listing = await prisma.marketplaceListing.create({
      data: { title, category, description: description || null, price, quantity, unit, location, organizationId: auth.user!.organizationId, sellerId: auth.user!.id },
      include: { seller: { select: { id: true, name: true, email: true } } },
    });
    return NextResponse.json({ listing: mapListing(listing) }, { status: 201 });
  } catch (error) {
    console.error("[marketplace POST]", error);
    return NextResponse.json({ error: "Unable to publish this listing." }, { status: 500 });
  }
}
