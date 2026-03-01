import mongoose from "mongoose";

const MemorySchema = new mongoose.Schema(
    {
        fact: {
            type: String,
            required: true,
        },
        context: {
            type: String,
            description: "Context or keywords related to the fact to help with retrieval",
        },
    },
    { timestamps: true }
);

export default mongoose.model("Memory", MemorySchema);
