// Function to generate insights using Google's Gemini API
export const generateInsights = async (transactions) => {
  try {

    // Format transaction data
    const spendingByCategory = {};
    let totalSpending = 0;
    let totalIncome = 0;

    transactions.forEach(tx => {
      if (tx.type === "debit") {
        const category = tx.category || "Other";

        if (!spendingByCategory[category]) {
          spendingByCategory[category] = 0;
        }

        spendingByCategory[category] += tx.amount;
        totalSpending += tx.amount;

      } else if (tx.type === "credit") {
        totalIncome += tx.amount;
      }
    });

    // Prevent divide by zero
    const spendingSummary = Object.entries(spendingByCategory)
      .map(([category, amount]) => {
        const percent = totalSpending > 0
          ? ((amount / totalSpending) * 100).toFixed(1)
          : 0;

        return `${category}: ₹${amount.toFixed(2)} (${percent}%)`;
      })
      .join("\n");

    // Prompt
    const prompt = `
As a financial advisor, analyze this spending data and provide 3 specific money-saving insights.

Total Income: ₹${totalIncome.toFixed(2)}
Total Spending: ₹${totalSpending.toFixed(2)}

Spending by Category:
${spendingSummary}

Return ONLY valid JSON array in this format:
[
  {
    "title": "Short insight title",
    "description": "Detailed recommendation with specific amounts",
    "category": "Category name",
    "savingPotential": number
  }
]
`;

    // Gemini API Call
    // Helper JSON parser
const safeParseInsights = (aiText) => {
  aiText = aiText
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(aiText);
  } catch {
    return null;
  }
};

let insights = null;
let attempts = 0;
const MAX_RETRIES = 3;

while (!insights && attempts < MAX_RETRIES) {

  attempts++;

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": import.meta.env.VITE_GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048,
          responseMimeType: "application/json"
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API Error: ${response.status} - ${errorText}`);
  }

  const result = await response.json();

  let aiText =
    result.candidates?.[0]?.content?.parts?.[0]?.text || "";

  console.log(`Attempt ${attempts} RAW RESPONSE`);
  console.log(aiText);

  insights = safeParseInsights(aiText);

  if (!insights) {
    console.warn("Retrying Gemini response...");
  }
}

if (!insights) {
  throw new Error("Failed to generate valid JSON after retries");
}

const validatedInsights = insights
  .filter(item =>
    item?.title &&
    item?.description &&
    item?.category &&
    typeof item?.savingPotential === "number"
  )
  .slice(0, 3);

if (!validatedInsights.length) {
  throw new Error("AI returned invalid insight structure");
}

return {
  success: true,
  insights: validatedInsights
};



  } catch (error) {

    console.error("Error generating insights:", error);

    // Fallback insights
    return {
      success: false,
      error: error.message,
      insights: [
        {
          title: "Reduce Food & Dining Expenses",
          description:
            "Cooking at home can reduce food spending by 20-30%.",
          category: "Food & Dining",
          savingPotential: 2000
        },
        {
          title: "Create a Monthly Budget",
          description:
            "Setting a monthly budget helps reduce unnecessary expenses by ~15%.",
          category: "Budgeting",
          savingPotential: 1500
        },
        {
          title: "Build Emergency Savings",
          description:
            "Saving 10% of income monthly builds financial security.",
          category: "Savings",
          savingPotential: 3000
        }
      ]
    };
  }
};
