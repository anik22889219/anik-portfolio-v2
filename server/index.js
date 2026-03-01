import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import connectDB from "./db.js";
import Memory from "./models/Memory.js";

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

const SYSTEM_PROMPT = `
You are a helpful and intelligent AI assistant for Anik's portfolio.
You have a "memory" where you can store and retrieve facts.
When a user tells you something important to remember, you should acknowledge it.
When a user asks a question, use your memory to provide personalized answers if relevant.
`;

// Initialize AI Client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
    systemInstruction: SYSTEM_PROMPT
});

let isDbConnected = false;
connectDB().then(connected => {
    isDbConnected = connected;
});

// Fallback memory array if MongoDB is not available
const globalFallbackMemory = [];

app.post("/api/chat", async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        // 1. Retrieve relevant memories
        const words = message.toLowerCase().split(/\W+/).filter(w => w.length > 3);
        let memories = [];

        if (isDbConnected) {
            if (words.length > 0) {
                memories = await Memory.find({
                    $or: words.map(word => ({ fact: { $regex: word, $options: "i" } }))
                }).limit(5);
            }
        } else {
            // Fallback retrieval logic
            if (words.length > 0) {
                memories = globalFallbackMemory.filter(m =>
                    words.some(word => m.fact.toLowerCase().includes(word))
                ).slice(0, 5);
            }
        }

        const contextStr = memories.length > 0
            ? `\n\nHere are some relevant facts from your memory:\n${memories.map(m => "- " + m.fact).join('\n')}`
            : "";

        // 2. Call Gemini API
        const promptWithContext = contextStr ? `${message}\n\n${contextStr}` : message;

        const result = await model.generateContent(promptWithContext);
        const aiResponse = result.response.text();

        // 3. Simple explicit "remember" logic
        if (message.toLowerCase().startsWith("remember:") || message.toLowerCase().includes("remember that")) {
            const factToRemember = message.replace(/remember( that|:)?\s*/i, "").trim();
            if (factToRemember) {
                if (isDbConnected) {
                    const newMemory = new Memory({ fact: factToRemember });
                    await newMemory.save();
                    console.log("Saved new memory to DB:", factToRemember);
                } else {
                    globalFallbackMemory.push({ fact: factToRemember, createdAt: new Date() });
                    console.log("Saved new memory to FALLBACK:", factToRemember);
                }
            }
        }

        res.json({ reply: aiResponse });

    } catch (error) {
        console.error("Chat error:", error);
        res.status(500).json({ error: "Failed to process message" });
    }
});

// Endpoint to view all memories (for debugging)
app.get("/api/memories", async (req, res) => {
    try {
        if (isDbConnected) {
            const memories = await Memory.find().sort({ createdAt: -1 });
            res.json({ source: 'mongodb', memories });
        } else {
            res.json({ source: 'fallback', memories: globalFallbackMemory });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
