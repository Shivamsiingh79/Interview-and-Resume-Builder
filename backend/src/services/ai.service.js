const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const pupeteer = require("puppeteer");
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY
});

// ✅ MANUAL STRICT JSON SCHEMA
const schema = {
  type: "object",
  required: [
    "matchScore",
    "technicalQuestions",
    "behavioralquestions",
    "skillsGap",
    "preparationPlan",
    "title"
  ],
  properties: {
    matchScore: {
      type: "number"
    },
    technicalQuestions: {
      type: "array",
      items: {
        type: "object",
        required: ["questions", "intention", "answer"],
        properties: {
          questions: { type: "string" },
          intention: { type: "string" },
          answer: { type: "string" }
        }
      }
    },
    behavioralquestions: {
      type: "array",
      items: {
        type: "object",
        required: ["questions", "intention", "answer"],
        properties: {
          questions: { type: "string" },
          intention: { type: "string" },
          answer: { type: "string" }
        }
      }
    },
    skillsGap: {
      type: "array",
      items: {
        type: "object",
        required: ["skill", "severity"],
        properties: {
          skill: { type: "string" },
          severity: {
            type: "string",
            enum: ["low", "medium", "high"]
          }
        }
      }
    },
    preparationPlan: {
      type: "array",
      items: {
        type: "object",
        required: ["day", "focus", "tasks"],
        properties: {
          day: { type: "number" },
          focus: { type: "string" },
          tasks: {
            type: "array",
            items: { type: "string" }
          }
        }
      }
    },
    title:{
        type:"string"
    }

    
  }
};



async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

  const prompt = `
You are generating a STRICT JSON interview report.

🚫 NEVER return flat arrays like:
["questions", "...", "intention", "..."]

✅ ALWAYS return:
[
  {
    "questions": "...",
    "intention": "...",
    "answer": "..."
  }
]

Include a short Professional title for the candidate based on the resume and self-description (e.g. "Senior Software Engineer", "Entry-Level Data Analyst", "Project Manager with 5+ years experience in construction", etc.) in the "title" field of the output JSON.

CRITICAL RULES:
- ONLY return valid JSON
- NO explanation text
- NO extra fields
- ALL arrays must contain OBJECTS only
- NEVER return strings inside arrays

Generate:
- 5-8 technical questions
- 5-8 behavioral questions
- skills gap with severity
- EXACTLY 7 day preparation plan

Resume:
${resume}

Self Description:
${selfDescription}

Job Description:
${jobDescription}
`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: schema
    }
  });

  try {
    const parsed = JSON.parse(response.text);

    console.log("\n✅ FINAL CLEAN OUTPUT:\n");
    console.dir(parsed, { depth: null });

    return parsed;

  } catch (err) {
    console.error("\n❌ JSON PARSE FAILED:\n", response.text);
    throw err;
  }
}


async function generatePdfFromHtml(htmlContent) {
  const browser = await pupeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    headless: true
  });
  const page = await browser.newPage();
  await page.setContent(htmlContent,{ waitUntil: 'networkidle0' }); 
  const pdfBuffer = await page.pdf({ 
    format: 'A4',margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' }
  });
  await browser.close();
  return pdfBuffer;

}


async function generateResumePdf({resume,selfDescription,jobDescription}){
    const resumepdfSchema=z.object({
      html:z.string().describe("The HTML content of the resume which can be converted to PDF using a library like Puppeteer.  ")
    })

    const prompt = `You are an expert resume formatter. Your job is to format the provided Resume text into a beautiful, ATS-friendly HTML resume, tailored to the Job Description.

    INPUT DATA:
    Resume: ${resume}
    Self Description: ${selfDescription}
    Job Description: ${jobDescription}

    CRITICAL RULES - YOU MUST FOLLOW THESE STRICTLY:
    1. NO HALLUCINATIONS: DO NOT invent fake names, fake links (like random GitHub/LinkedIn), or fake data. Use ONLY the exact Name, Contact details, and Links provided in the original Resume.
    2. PRESERVE ALL ORIGINAL DATA: You MUST include ALL Education (degrees, universities, dates), ALL Experience, and ALL Projects from the original resume. Do not drop them.
    3. TAILORING: You may improve the phrasing of bullet points to better align with the Job Description and Self Description, but the factual timeline and details must remain exactly as given.

    The response MUST be a JSON object with a single field "html" containing the HTML content of the resume. 
    The HTML should be well-structured, professional, and suitable for conversion to PDF using Puppeteer. 
    Do not include any Markdown wrapping around the JSON. Return only the raw JSON string.`;

    const response=await ai.models.generateContent({
        model:"gemini-3-flash-preview",
        contents:prompt,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: zodToJsonSchema(resumepdfSchema)
        }
    });

    const jsonContent= JSON.parse(response.text);

    const pdfBuffer=await generatePdfFromHtml(jsonContent.html);

    return pdfBuffer;
}




module.exports = { generateInterviewReport, generateResumePdf };