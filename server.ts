import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google GenAI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API endpoint for analyzing symptoms
app.post("/api/analyze", async (req, res) => {
  try {
    const { symptoms, customSymptoms, demographics } = req.body;

    if (!symptoms || !Array.isArray(symptoms)) {
      return res.status(400).json({ error: "Symptoms list is required." });
    }

    const symptomsText = symptoms.length > 0 ? symptoms.join(", ") : "None pre-selected";
    const customText = customSymptoms ? `Custom symptoms or notes described by patient: ${customSymptoms}` : "";
    const demoText = demographics ? `Patient Details: Age ${demographics.age || 'N/A'}, Gender ${demographics.gender || 'N/A'}, Duration of symptoms: ${demographics.duration || 'N/A'}` : "";

    const prompt = `
      You are an expert AI clinical assistant named MeDoctor. Analyze the following patient symptoms and details carefully:
      
      Pre-selected Symptoms: ${symptomsText}
      ${customText}
      ${demoText}
      
      Provide a highly precise analysis. Please return:
      1. A likely prediction or potential conditions that may cause these symptoms (explain why, and list likelihood as High, Moderate, or Low).
      2. Simple medication suggestions (including over-the-counter medications, lifestyle changes, or home remedies).
      3. A recommended medical specialist to consult (e.g. Dermatologist, Cardiologist, ENT, Gastroenterologist, Neurologist, etc.) and why.
      4. A severity assessment (low, medium, high) and level of urgency (routine, urgent, emergency).
      5. Standard medical disclaimer.
      6. A list of 2-3 crucial follow-up questions the patient should ask their doctor.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are MeDoctor, an advanced virtual medical clinical advisor. You analyze symptoms carefully and logically. You never give definitive diagnoses; you predict potential possibilities and strongly advise on visiting professional healthcare providers. You always provide simple, safe, common medications (e.g. paracetamol, ibuprofen, antihistamines, oral rehydration salts, or home remedies like rest, hydration, ice/heat packs) but with strict warning labels to consult doctors or pharmacists.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            possibleConditions: {
              type: Type.ARRAY,
              description: "List of possible conditions predicting what may have happened.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Name of the condition." },
                  probability: { type: Type.STRING, description: "Likelihood (e.g. High, Moderate, Low)." },
                  explanation: { type: Type.STRING, description: "Brief plain-English explanation of why this is possible based on symptoms." },
                },
                required: ["name", "probability", "explanation"],
              }
            },
            medicationSuggestions: {
              type: Type.ARRAY,
              description: "Simple medication or remedy suggestions.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Name of over-the-counter medicine, hydration, or remedy (e.g., Acetaminophen, rest, warm salt water rinse)." },
                  purpose: { type: Type.STRING, description: "What it helps with (e.g., relieves pain, lowers fever, reduces swelling)." },
                  instructions: { type: Type.STRING, description: "Simple safety instructions or general guidance (e.g. Consult pharmacist, take after meals)." }
                },
                required: ["name", "purpose", "instructions"],
              }
            },
            recommendedSpecialist: {
              type: Type.OBJECT,
              description: "The specialist doctor they should consult.",
              properties: {
                specialty: { type: Type.STRING, description: "Specialty name (e.g., Cardiologist, ENT Specialist, Dermatologist, General Physician, Neurologist, Pulmonologist)." },
                reason: { type: Type.STRING, description: "Why this specialist is the most appropriate for these symptoms." },
                alternative: { type: Type.STRING, description: "Alternative choice (e.g., primary care doctor, family medicine, urgent care clinic)." }
              },
              required: ["specialty", "reason"],
            },
            assessment: {
              type: Type.OBJECT,
              description: "Overall severity and urgency assessment.",
              properties: {
                severity: { type: Type.STRING, description: "Low, Medium, or High." },
                urgency: { type: Type.STRING, description: "Routine Consultation, Urgent Care, or Emergency Room." },
                guideline: { type: Type.STRING, description: "Immediate instruction for when to seek instant medical help (red flags)." }
              },
              required: ["severity", "urgency", "guideline"],
            },
            followUpQuestions: {
              type: Type.ARRAY,
              description: "2-3 questions the patient can ask their doctor.",
              items: { type: Type.STRING },
            },
            disclaimer: {
              type: Type.STRING,
              description: "Strict medical disclaimer clarifying that this is an AI tool and not professional medical advice."
            }
          },
          required: [
            "possibleConditions",
            "medicationSuggestions",
            "recommendedSpecialist",
            "assessment",
            "followUpQuestions",
            "disclaimer"
          ],
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response from Gemini API.");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Analysis failed:", error);
    res.status(500).json({ error: error.message || "An error occurred during medical analysis." });
  }
});

// Start the server asynchronously to avoid top-level await in CJS formats
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});

