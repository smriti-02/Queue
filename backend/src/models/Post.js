import mongoose from "mongoose";

const platformResultSchema = new mongoose.Schema(
    {
        platform: { type: String, required: true },
        account: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
        status: { type: String, enum: ["pending", "published", "failed"], default: "pending" },
        remotePostId: { type: String, default: "" },
        error: { type: String, default: "" },
        publishedAt: { type: Date },
        simulated: { type: Boolean, default: false },
    },
    { _id: false }
);

const postSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        content: { type: String, required: true },
        mediaUrls: [{ type: String }],
        title: { type: String, default: "" },
        videoUrl: { type: String, default: "" },
        platforms: [{ type: String, enum: ["instagram", "linkedin", "facebook", "youtube"] }],
        results: [platformResultSchema],
        status: {
            type: String,
            enum: ["draft", "scheduled", "published", "failed"],
            default: "draft",
        },
        scheduledAt: { type: Date },
        publishedAt: { type: Date },
        aiGenerated: { type: Boolean, default: false },
        analytics: {
            impressions: { type: Number, default: 0 },
            likes: { type: Number, default: 0 },
            comments: { type: Number, default: 0 },
            shares: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

postSchema.index({ user: 1, status: 1, scheduledAt: 1 });

export default mongoose.model("Post", postSchema);
