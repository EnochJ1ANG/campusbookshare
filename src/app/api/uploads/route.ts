import { NextResponse } from "next/server";
import { saveUploadedImage } from "@/lib/uploads";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an image file under the 'file' field." },
        { status: 400 }
      );
    }

    const url = await saveUploadedImage(file);
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to upload image.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
