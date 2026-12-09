import mongoose from "mongoose";

// A connected social media account (Twitter/X, Instagram, LinkedIn, Facebook, ...).
// accessToken/refreshToken are placeholders for real OAuth tokens once each
// provider's app is registered - see src/services/socialProviders.
const accountSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        platform: {
            type: String,
            enum: ["instagram", "linkedin", "facebook", "youtube"],
            required: true,
        },
        displayName: { type: String, required: true },
        handle: { type: String, default: "" },
        avatarUrl: { type: String, default: "" },
        accessToken: { type: String, select: false },
        refreshToken: { type: String, select: false },
        tokenExpiresAt: { type: Date },
        status: { type: String, enum: ["connected", "disconnected", "expired"], default: "connected" },
    },
    { timestamps: true }
);

accountSchema.index({ user: 1, platform: 1, handle: 1 }, { unique: true });

export default mongoose.model("Account", accountSchema);
