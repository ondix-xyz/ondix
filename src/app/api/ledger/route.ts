import { allowPublic, tooMany } from "@/lib/guard";
import { getStore } from "@/lib/server/store";
import { readLedger } from "@/lib/server/ledger";
import { fail, ok } from "@/lib/server/respond";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/* Claims, attestations and the event trail of OndixEvidenceLedger (deployed: false until the address is set). Rate limited. */
export async function GET(request: Request) {
  if (!(await allowPublic(getStore(), request, "ledger", 30, 900))) return tooMany();
  try {
    return ok(await readLedger(), 10);
  } catch (e) {
    return fail(e);
  }
}
