import { v2 as cloudinary } from "cloudinary";

// GET /api/upload/signature
// Generates a short-lived signature for secure client-side direct uploads to Cloudinary.
// The Cloudinary API secret is kept secure on the server and never exposed to the client.
export function getUploadSignature(req, res) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
        return res.status(400).json({
            message: "Cloudinary is not configured on the server. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env, or paste a public URL.",
        });
    }

    try {
        const timestamp = Math.round(new Date().getTime() / 1000);
        const folder = "queue_media";

        const paramsToSign = {
            folder,
            timestamp,
        };

        const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

        return res.json({
            signature,
            timestamp,
            folder,
            apiKey,
            cloudName,
        });
    } catch (err) {
        return res.status(500).json({ message: "Failed to generate upload signature: " + err.message });
    }
}
