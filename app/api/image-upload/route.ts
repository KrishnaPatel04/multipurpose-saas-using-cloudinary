import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import { auth } from "@clerk/nextjs/server";
import { createHash, randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const DEVICE_COOKIE = "device_id";
const MAX_FREE_TRIES_PER_IP_PER_DAY = 10;

function getIpHash(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();

  let deviceId = request.cookies.get(DEVICE_COOKIE)?.value;
  const isNewDevice = !deviceId;
  if (!deviceId) deviceId = randomUUID();

  const withCookie = (res: NextResponse) => {
    if (isNewDevice) {
      res.cookies.set(DEVICE_COOKIE, deviceId!, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }
    return res;
  };

  let freeTryId: string | null = null;

  try {
    // logged-out users: one free try per device, capped per IP
    if (!userId) {
      const ipHash = getIpHash(request);

      const deviceUsed = await prisma.freeTry.findUnique({ where: { deviceId } });
      const ipCount = await prisma.freeTry.count({
        where: {
          ipHash,
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      });

      if (deviceUsed || ipCount >= MAX_FREE_TRIES_PER_IP_PER_DAY) {
        return withCookie(
          NextResponse.json(
            { error: "Free try used. Please sign in.", code: "FREE_TRY_USED" },
            { status: 401 }
          )
        );
      }

      const created = await prisma.freeTry.create({ data: { deviceId, ipHash } });
      freeTryId = created.id;
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file || !file.type.startsWith("image/")) {
      if (freeTryId) await prisma.freeTry.delete({ where: { id: freeTryId } }).catch(() => {});
      return withCookie(
        NextResponse.json({ error: "A valid image is required" }, { status: 400 })
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: "next-cloudinary-uploads" }, (error, result) => {
          if (error || !result) reject(error);
          else resolve(result);
        })
        .end(buffer);
    });

    // signed-in users: save the image so it shows on Home
    if (userId) {
      await prisma.imageAsset.create({
        data: {
          userId,
          publicId: result.public_id,
          fileName: file.name,
          bytes: result.bytes,
          width: result.width,
          height: result.height,
        },
      });
    }

    return withCookie(NextResponse.json({ publicId: result.public_id }, { status: 200 }));
  } catch (error) {
    // a failed upload shouldn't burn users free try
    if (freeTryId) await prisma.freeTry.delete({ where: { id: freeTryId } }).catch(() => {});
    console.error("Upload image failed", error);
    return withCookie(NextResponse.json({ error: "Upload image failed" }, { status: 500 }));
  }
}