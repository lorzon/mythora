import { readRel } from "@/lib/storage";
import { fail } from "@/lib/api";

const TYPES: Record<string, string> = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", apk: "application/vnd.android.package-archive" };

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    const rel = path.join("/");
    const buf = await readRel(rel);
    const ext = rel.split(".").pop() ?? "";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(ext === "apk" ? { "Content-Disposition": `attachment; filename="mythora.apk"` } : {}),
      },
    });
  } catch (e) {
    return fail(e);
  }
}
