import { NextResponse } from "next/server";
import { requireAuth, requirePermission } from "../../../../lib/api-auth";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  getUserNotificationPreferences,
  isValidPhone,
  needsPhoneForChannels,
  normalizePhone,
  parseNotificationPreferences,
  saveUserNotificationPreferences,
  type DeliveryMode,
  DELIVERY_MODES,
} from "../../../../lib/notification-preferences";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { clampText } from "../../../../lib/security";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) {
    return auth.error;
  }

  const { preferences, phone } = await getUserNotificationPreferences(auth.user!.id);

  return NextResponse.json({
    preferences,
    phone: phone ?? "",
  });
}

export async function POST(request: Request) {
  try {
    const auth = await requirePermission("canManageNotificationPreferences");
    if (auth.error) {
      return auth.error;
    }

    const rateLimited = enforceRateLimit(
      request,
      `notification-preferences:${auth.user!.id}`,
      20,
      60 * 60 * 1000,
    );
    if (rateLimited) {
      return rateLimited;
    }

    const body = (await request.json()) as {
      irrigation?: boolean;
      harvest?: boolean;
      inventory?: boolean;
      deliveryModes?: string[];
      phone?: string;
    };

    const current = await getUserNotificationPreferences(auth.user!.id);
    const deliveryModes = Array.isArray(body.deliveryModes)
      ? body.deliveryModes.filter((mode): mode is DeliveryMode =>
          typeof mode === "string" && DELIVERY_MODES.includes(mode as DeliveryMode),
        )
      : current.preferences.deliveryModes;

    const preferences = parseNotificationPreferences({
      irrigation: typeof body.irrigation === "boolean" ? body.irrigation : current.preferences.irrigation,
      harvest: typeof body.harvest === "boolean" ? body.harvest : current.preferences.harvest,
      inventory: typeof body.inventory === "boolean" ? body.inventory : current.preferences.inventory,
      deliveryModes: deliveryModes.length > 0 ? deliveryModes : DEFAULT_NOTIFICATION_PREFERENCES.deliveryModes,
    });

    const phoneInput = body.phone !== undefined ? clampText(body.phone.trim(), 32) : current.phone ?? "";

    if (needsPhoneForChannels(preferences.deliveryModes) && !phoneInput) {
      return NextResponse.json(
        { error: "A mobile number is required for SMS or WhatsApp alerts." },
        { status: 400 },
      );
    }

    if (phoneInput && !isValidPhone(phoneInput)) {
      return NextResponse.json(
        { error: "Enter a valid mobile number with country code (e.g. +2348012345678)." },
        { status: 400 },
      );
    }

    await saveUserNotificationPreferences(
      auth.user!.id,
      preferences,
      body.phone !== undefined ? normalizePhone(phoneInput) : undefined,
    );

    return NextResponse.json({
      success: true,
      message: "Notification preferences updated.",
      preferences,
      phone: phoneInput ? normalizePhone(phoneInput) : "",
    });
  } catch (error) {
    console.error("[notifications preferences POST]", error);
    return NextResponse.json({ error: "Unable to save notification settings." }, { status: 500 });
  }
}
