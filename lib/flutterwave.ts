type FlutterwaveInitializeResponse = {
  status: string;
  message: string;
  data?: { link?: string };
};

type FlutterwaveVerifyResponse = {
  status: string;
  message: string;
  data?: {
    id?: number;
    tx_ref?: string;
    status?: string;
    amount?: number;
    currency?: string;
    customer?: { email?: string };
    meta?: Record<string, unknown>;
  };
};

function getSecretKey() {
  return process.env.FLUTTERWAVE_SECRET_KEY?.trim() ?? "";
}

export function isFlutterwaveConfigured() {
  return getSecretKey().length > 0;
}

async function flutterwaveRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const secretKey = getSecretKey();
  if (!secretKey) {
    throw new Error("Flutterwave is not configured.");
  }

  const response = await fetch(`https://api.flutterwave.com/v3${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(
      typeof payload.message === "string" ? payload.message : "Flutterwave request failed.",
    );
  }

  return payload;
}

export async function initializeFlutterwavePayment(input: {
  txRef: string;
  amount: number;
  currency: string;
  email: string;
  name: string;
  plan: string;
  userId: string;
  redirectUrl: string;
}) {
  const payload = await flutterwaveRequest<FlutterwaveInitializeResponse>("/payments", {
    method: "POST",
    body: JSON.stringify({
      tx_ref: input.txRef,
      amount: input.amount,
      currency: input.currency,
      redirect_url: input.redirectUrl,
      customer: {
        email: input.email,
        name: input.name,
      },
      customizations: {
        title: "AgriSaaS Subscription",
        description: `${input.plan.charAt(0).toUpperCase()}${input.plan.slice(1)} plan subscription`,
        logo: `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/favicon.ico`,
      },
      meta: {
        plan: input.plan,
        userId: input.userId,
      },
    }),
  });

  if (payload.status !== "success" || !payload.data?.link) {
    throw new Error(payload.message || "Unable to start Flutterwave checkout.");
  }

  return payload.data.link;
}

export async function verifyFlutterwaveTransaction(transactionId: string) {
  const payload = await flutterwaveRequest<FlutterwaveVerifyResponse>(
    `/transactions/${transactionId}/verify`,
    { method: "GET" },
  );

  if (payload.status !== "success" || !payload.data) {
    throw new Error(payload.message || "Unable to verify Flutterwave payment.");
  }

  return payload.data;
}

export function isSuccessfulFlutterwavePayment(data: FlutterwaveVerifyResponse["data"]) {
  return data?.status === "successful";
}
