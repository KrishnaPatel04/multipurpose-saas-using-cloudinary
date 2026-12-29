import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const video = await prisma.video.findUnique({
      where: { shareId: id },
      select: {
        title: true,
        description: true,
        publicId: true,
        originalSize: true,
        compressedSize: true,
        duration: true,
        createdAt: true,
      },
    });
    if (video) return NextResponse.json({ type: "video", data: video });

    const image = await prisma.imageAsset.findUnique({
      where: { shareId: id },
      select: {
        fileName: true,
        publicId: true,
        bytes: true,
        width: true,
        height: true,
        createdAt: true,
      },
    });
    if (image) return NextResponse.json({ type: "image", data: image });

    return NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}