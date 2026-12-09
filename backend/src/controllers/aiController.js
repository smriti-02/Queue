import axios from "axios";

const HASHTAG_BANK = ["growth", "socialmedia", "contentcreator", "marketing", "branding", "digitalmarketing"];

function templateGenerate(topic, tone, platform) {
    const openers = {
        friendly: [`Let's talk about ${topic} 👋`, `Quick thought on ${topic}...`],
        professional: [`Insight: ${topic}.`, `A key consideration for ${topic}:`],
        playful: [`Okay but can we talk about ${topic}? 😅`, `${topic} is living rent-free in our heads.`],
        bold: [`Stop scrolling. ${topic} is about to change.`, `Unpopular opinion about ${topic}:`],
    };
    const set = openers[tone] || openers.friendly;
    const opener = set[Math.floor(Math.random() * set.length)];

    const hashtags = HASHTAG_BANK.sort(() => 0.5 - Math.random())
        .slice(0, 3)
        .map((h) => `#${h}`)
        .join(" ");

    if (platform === "youtube") {
        const title = `${topic.slice(0, 70)} | Full Guide`;
        const description = `${opener}\n\nIn this video, we break down key insights and practical takeaways about ${topic}. Watch till the end for all the details!\n\n🔔 Don't forget to subscribe and leave a comment below!\n\n${hashtags}`;
        return { title, description };
    }

    const bodies = {
        linkedin: `${opener}\n\nA few takeaways from working on this:\n• It saves time\n• It scales with your team\n• It's easier than it looks`,
        instagram: `${opener}\n\nSwipe through to see how it fits into your workflow. ✨`,
        facebook: `${opener}\n\nCurious what you all think - drop a comment below!`,
    };

    return `${bodies[platform] || bodies.linkedin || opener}\n\n${hashtags}`;
}

// POST /api/ai/generate-post  { topic, tone, platform }
// Uses an LLM provider if LLM_API_KEY is set, otherwise falls back to a local
// template generator so the feature works out of the box.
export async function generatePost(req, res, next) {
    try {
        const { topic, tone = "friendly", platform = "linkedin" } = req.body;
        if (!topic) {
            return res.status(400).json({ message: "topic is required" });
        }

        if (process.env.LLM_API_KEY) {
            try {
                if (platform === "youtube") {
                    const response = await axios.post(
                        process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1/chat/completions",
                        {
                            model: process.env.LLM_MODEL || "qwen/qwen3.8-27b",
                            messages: [
                                {
                                    role: "system",
                                    content: `You are an expert YouTube content creator. Generate a click-worthy YouTube video title and an engaging YouTube video description with call-to-actions, outline or timestamps, and 2-3 hashtags. Tone: ${tone}. You MUST respond with ONLY a valid JSON object with keys "title" and "description", nothing else.`,
                                },
                                { role: "user", content: `Video topic: ${topic}` },
                            ],
                            response_format: { type: "json_object" },
                            max_tokens: 450,
                        },
                        { headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}` } }
                    );

                    const rawText = response.data.choices[0].message.content.trim();
                    let title = "";
                    let description = "";

                    try {
                        const parsed = JSON.parse(rawText);
                        title = parsed.title?.trim() || "";
                        description = parsed.description?.trim() || "";
                    } catch {
                        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
                        if (jsonMatch) {
                            try {
                                const parsed = JSON.parse(jsonMatch[0]);
                                title = parsed.title?.trim() || "";
                                description = parsed.description?.trim() || "";
                            } catch {}
                        }
                    }

                    if (!title) title = `${topic} | Full Guide`;
                    if (!description) description = rawText;

                    return res.json({
                        title,
                        description,
                        content: description,
                        source: "llm",
                    });
                }

                const response = await axios.post(
                    process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1/chat/completions",
                    {
                        model: process.env.LLM_MODEL || "qwen/qwen3.8-27b",
                        messages: [
                            {
                                role: "system",
                                content: `You write short, engaging ${platform} posts. Tone: ${tone}. Include 2-3 relevant hashtags.`,
                            },
                            { role: "user", content: `Write a post about: ${topic}` },
                        ],
                        max_tokens: 250,
                    },
                    { headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}` } }
                );

                const text = response.data.choices[0].message.content.trim();
                return res.json({ content: text, source: "llm" });
            } catch (llmErr) {
                console.error(
                    "[error] LLM API call failed:",
                    llmErr.response?.data || llmErr.message
                );
                const fallback = templateGenerate(topic, tone, platform);
                if (platform === "youtube") {
                    return res.json({
                        title: fallback.title,
                        description: fallback.description,
                        content: fallback.description,
                        source: "template",
                        warning: "AI generation failed, falling back to template.",
                    });
                }
                return res.json({ 
                    content: fallback, 
                    source: "template", 
                    warning: "AI generation failed, falling back to template." 
                });
            }
        }

        const fallback = templateGenerate(topic, tone, platform);
        if (platform === "youtube") {
            return res.json({
                title: fallback.title,
                description: fallback.description,
                content: fallback.description,
                source: "template",
            });
        }
        res.json({ content: fallback, source: "template" });
    } catch (err) {
        next(err);
    }
}
