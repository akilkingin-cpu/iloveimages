
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL = "gemini-3.1-flash-image";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY नहीं मिली। .env.local जाँचें।" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const image = body.image;
    const prompt = body.prompt;

    if (typeof image !== "string" || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "Photo और editing instruction जरूरी हैं।" },
        { status: 400 }
      );
    }

    const match = image.match(
      /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/
    );

    if (!match) {
      return NextResponse.json(
        { error: "केवल PNG, JPG और WEBP फोटो स्वीकार हैं।" },
        { status: 400 }
      );
    }

    const mimeType = match[1];
    const base64Data = match[2];

    if (base64Data.length > 12_000_000) {
      return NextResponse.json(
        { error: "फोटो बहुत बड़ी है। छोटी फोटो upload करें।" },
        { status: 413 }
      );
    }

    const safePrompt = `
You are a professional photo editing assistant.

Edit the supplied photograph according to this instruction:
${prompt.trim()}

Important:
- Preserve the original person's identity and facial structure.
- Preserve realistic anatomy and body proportions.
- Keep the result natural and photorealistic.
- Do not add unnecessary people or objects.
- Return an edited image, not just a text description.
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
                {
                  text: safePrompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
          },
        }),
        signal: AbortSignal.timeout(110_000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", result);

      return NextResponse.json(
        {
          error:
            result?.error?.message ||
            "Google Gemini image editing में समस्या आई।",
        },
        { status: response.status }
      );
    }

    const parts = result?.candidates?.[0]?.content?.parts || [];

    const outputImage = parts.find(
      (part: { inlineData?: { data?: string; mimeType?: string } }) =>
        part.inlineData?.data
    )?.inlineData;

    if (!outputImage?.data) {
      const message = parts
        .map((part: { text?: string }) => part.text || "")
        .filter(Boolean)
        .join(" ");

      return NextResponse.json(
        {
          error: message || "Gemini ने edited image नहीं लौटाई। दोबारा कोशिश करें।",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      image: `data:${outputImage.mimeType || "image/png"};base64,${outputImage.data}`,
      message: "Photo successfully edited.",
    });
  } catch (error) {
    console.error("Photo makeover error:", error);

    return NextResponse.json(
      { error: "Server error. थोड़ी देर बाद दोबारा कोशिश करें।" },
      { status: 500 }
    );
  }
}
