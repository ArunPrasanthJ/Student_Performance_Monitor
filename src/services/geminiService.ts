import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const getStudentPerformanceInsight = async (studentName: string, marks: any[]) => {
  if (!process.env.GEMINI_API_KEY) return "AI Insights unavailable (API Key missing).";

  const prompt = `Analyze the academic performance of student ${studentName} based on these marks: ${JSON.stringify(marks)}. Provide a brief, professional summary of strengths and areas for improvement. Keep it under 100 words.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating AI insights.";
  }
};
