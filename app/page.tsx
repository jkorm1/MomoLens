import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { MoMoLens } from "@/components/momolens";

export default async function Page() {
  const token = (await cookies()).get("momolens_session")?.value;
  let subscriberName = "";
  if (
    token &&
    !(process.env.NODE_ENV === "production" && !process.env.MOMO_SESSION_SECRET)
  ) {
    try {
      const secret = new TextEncoder().encode(
        process.env.MOMO_SESSION_SECRET ||
          "momolens-development-only-secret-change-before-deploy-2026",
      );
      const { payload } = await jwtVerify(token, secret);
      subscriberName = typeof payload.name === "string" ? payload.name : "";
    } catch {}
  }
  return <MoMoLens initialSubscriber={subscriberName} />;
}
