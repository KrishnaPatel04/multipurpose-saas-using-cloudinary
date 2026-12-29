import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

type AssetType = "video" | "image";

async function parseBody(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (
    !body ||
    (body.type !== "video" && body.type !== "image") ||
    typeof body.id !== "string"
  ) {
    return null;
  }
  return body as { type: AssetType; id: string };
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { type, id } = body;

  try {
    const existing =
      type === "video"
        ? await prisma.video.findFirst({ where: { id, userId }, select: { shareId: true } })
        : await prisma.imageAsset.findFirst({ where: { id, userId }, select: { shareId: true } });

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (existing.shareId) {
      return NextResponse.json({ shareId: existing.shareId });
    }

    const shareId = randomBytes(9).toString("base64url");

    if (type === "video") {
      await prisma.video.update({ where: { id }, data: { shareId } });
    } else {
      await prisma.imageAsset.update({ where: { id }, data: { shareId } });
    }

    return NextResponse.json({ shareId });
  } catch (error) {
    console.error("Create share link failed", error);
    return NextResponse.json({ error: "Could not create link" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseBody(request);
  if (!body) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { type, id } = body;

  try {
    if (type === "video") {
      await prisma.video.updateMany({ where: { id, userId }, data: { shareId: null } });
    } else {
      await prisma.imageAsset.updateMany({ where: { id, userId }, data: { shareId: null } });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Revoke share link failed", error);
    return NextResponse.json({ error: "Could not stop sharing" }, { status: 500 });
  }
}