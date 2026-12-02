

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "OPENAI_API_KEY .env.local में नहीं मिली।" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return Response.json(
        { error: "पहले अपनी फोटो चुनें।" },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(image.type)) {
      return Response.json(
        { error: "केवल JPG, PNG और WEBP फोटो स्वीकार हैं।" },
        { status: 400 }
      );
    }

    if (image.size > MAX_FILE_SIZE) {
      return Response.json(
        { error: "फोटो 10 MB से छोटी होनी चाहिए।" },
        { status: 400 }
      );
    }

    const prompt = `
Professionally enhance this exact uploaded photograph.
Improve natural clarity, visible fine details, realistic sharpness,
lighting, exposure, color balance and texture.
Reduce visible image noise and compression artifacts where possible.
Preserve the original person's identity, facial structure, expression,
age, pose, hairstyle, clothing, objects and composition as closely as possible.
Do not change the person's identity or invent details.
Do not add text, logos, watermarks, objects or a new background.
Keep the result natural and photorealistic.
This is a photo restoration and enhancement task, not a creative redesign.
`;

    const openAIForm = new FormData();
    openAIForm.append("model", "gpt-image-2.6-sunburst");
    openAIForm.append("image[]", image, image.name);
    openAIForm.append("prompt", prompt);
    openAIForm.append("output_format", "png");

    const response = await fetch(
      "https://api.openai.com/v1/images/edits",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: openAIForm,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("OpenAI image edit error:", result);

      return Response.json(
        {
          error:
            result?.error?.message ||
            "AI फोटो enhance नहीं कर पाया। दोबारा कोशिश करें।",
        },
        { status: response.status }
      );
    }

    const base64 = result?.data?.[0]?.b64_json;

    if (!base64) {
      return Response.json(
        { error: "AI से फोटो का परिणाम नहीं मिला।" },
        { status: 502 }
      );
    }

    return Response.json({
      image: `data:image/png;base64,${base64}`,
      format: "png",
    });
  } catch (error) {
    console.error("Photo enhancer server error:", error);

    return Response.json(
      { error: "Server में समस्या आई। कृपया फिर कोशिश करें।" },
      { status: 500 }
    );
  }
}
