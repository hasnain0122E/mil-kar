import { json, requireStaff, route } from "@/server/http";
import { makeSeed } from "@/server/seed";

export const POST = route(async () => {
  const { store } = await requireStaff();
  await store.reset(makeSeed());
  return json({ ok: true });
});
