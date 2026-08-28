import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  return session?.user as { id: string; name?: string | null; email?: string | null; image?: string | null } | undefined;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user?.id) throw new Error("Unauthorized");
  return user as { id: string; name?: string | null; email: string; image?: string | null };
}
