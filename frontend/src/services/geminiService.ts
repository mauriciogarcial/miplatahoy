import { GoogleGenAI, Type } from "@google/genai";
import { Transaction } from '../types/transaction.types';
import { CATEGORIES } from '../constants/config';

// AI Service for Gemini integration
export class AIService {
    private ai: GoogleGenAI | null = null;
    private hasKey = false;
    private modelId = "gemini-2.5-flash";
    private multimodalModelId = "gemini-flash-latest";

    constructor() {
        // Key will be set dynamically
    }

    setApiKey(key?: string) {
        if (key) {
            this.ai = new GoogleGenAI({ apiKey: key });
            this.hasKey = true;
        } else {
            this.ai = null;
            this.hasKey = false;
        }
    }

    async getCoachTip(transactions: Transaction[], totalBalance: number): Promise<string> {
        if (!this.hasKey || !this.ai) return "Configura tu API Key para recibir consejos personalizados.";

        const recentTx = transactions.slice(0, 10).map(t => ({
            amount: t.amount,
            type: t.type,
            desc: t.description || 'Sin descripci�n',
            date: t.date
        }));

        const prompt = `
      Act as a friendly, warm financial coach for a user in Colombia (currency COP).
      User Balance: $${totalBalance}.
      Recent Transactions: ${JSON.stringify(recentTx)}.
      
      Give a SINGLE, SHORT sentence (max 20 words) of advice or motivation in Spanish.
      Be casual but helpful. If balance is low, be encouraging. If high, suggest saving.
      Do NOT mention specific dates or IDs.
    `;

        try {
            const response = await this.ai.models.generateContent({
                model: this.modelId,
                contents: prompt,
            });
            return response.text || "�Sigue as�! Cuidar tu dinero es cuidar tu futuro.";
        } catch (e) {
            console.error("AI Error", e);
            return "Hubo un problema con la IA. Revisa tu API Key.";
        }
    }

    async categorizeTransaction(description: string): Promise<{ categoryId: string, subCategoryId?: string }> {
        if (!this.hasKey || !this.ai) return { categoryId: 'other' };

        const categoriesText = CATEGORIES
            .filter(c => c.id !== 'income')
            .map(c => {
                const subCats = c.subCategories ? ` (sub-categories: ${c.subCategories.map(sc => sc.id).join(', ')})` : '';
                return `${c.id}${subCats}`;
            }).join(', ');

        const prompt = `
      Categorize this expense description: "${description}".
      Available categories: ${categoriesText}.
      Return the category and sub-category as a string like "category/subcategory" or just "category" if no sub-category applies.
      If unsure, return 'other'.
    `;

        try {
            const response = await this.ai.models.generateContent({
                model: this.modelId,
                contents: prompt,
            });
            const text = response.text?.trim().toLowerCase() || 'other';
            const [catId, subCatId] = text.split('/');

            const foundCat = CATEGORIES.find(c => c.id === catId);
            if (foundCat) {
                const foundSubCat = foundCat.subCategories?.find(sc => sc.id === subCatId);
                return {
                    categoryId: foundCat.id,
                    subCategoryId: foundSubCat ? foundSubCat.id : undefined
                };
            }
            return { categoryId: 'other' };
        } catch (e) {
            return { categoryId: 'other' };
        }
    }

    async parseTransactionFromText(text: string): Promise<{ amount: number; type: 'INCOME' | 'EXPENSE'; description: string } | null> {
        if (!this.hasKey || !this.ai) return null;

        const prompt = `
      Analyze the following financial transaction description in Spanish (from Colombia, currency is COP) and extract the amount, type, and a clean description.

      Text: "${text}"

      - "amount" should be a number, without commas or currency symbols.
      - "type" must be either "INCOME" or "EXPENSE".
      - "description" should be a short, clean summary of the transaction.

      Examples:
      - "Pagu� 50.000 de la factura de luz" -> { "amount": 50000, "type": "EXPENSE", "description": "Factura de luz" }
      - "caf� y pan por 8500" -> { "amount": 8500, "type": "EXPENSE", "description": "Caf� y pan" }
      - "recib� 2.000.000 de salario" -> { "amount": 2000000, "type": "INCOME", "description": "Salario" }
      - "mercado en el �xito 150 mil" -> { "amount": 150000, "type": "EXPENSE", "description": "Mercado en el �xito" }
    `;

        try {
            const response = await this.ai.models.generateContent({
                model: this.modelId,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            amount: { type: Type.NUMBER, description: "The transaction amount as a number." },
                            type: { type: Type.STRING, description: "Must be 'INCOME' or 'EXPENSE'." },
                            description: { type: Type.STRING, description: "A clean description of the transaction." },
                        },
                        required: ["amount", "type", "description"]
                    }
                }
            });

            const jsonStr = response.text.trim();
            const parsed = JSON.parse(jsonStr);

            if (parsed.amount && parsed.type && parsed.description) {
                return parsed as { amount: number; type: 'INCOME' | 'EXPENSE'; description: string };
            }
            return null;
        } catch (e) {
            console.error("AI Parsing Error", e);
            return null;
        }
    }

    async analyzeReceiptImage(base64Data: string, mimeType: string): Promise<{ amount: number; description: string; categoryId: string, subCategoryId?: string } | null> {
        if (!this.hasKey || !this.ai) return null;

        const imagePart = {
            inlineData: {
                mimeType,
                data: base64Data,
            },
        };

        const textPart = {
            text: `Analyze this receipt image from Colombia. Extract the total amount, a short description (like the merchant name), and suggest a category.
        
        Available categories: ${CATEGORIES.filter(c => c.id !== 'income').map(c => c.id).join(', ')}.
        
        Return a JSON object with "amount", "description", and "categoryId". If you can suggest a sub-category, add "subCategoryId". Example: { "amount": 15000, "description": "Starbucks", "categoryId": "food", "subCategoryId": "restaurants" }. If you can't read the image, return null.`
        };

        try {
            const response = await this.ai.models.generateContent({
                model: this.multimodalModelId,
                contents: { parts: [textPart, imagePart] },
                config: { responseMimeType: "application/json" }
            });
            const parsed = JSON.parse(response.text);
            if (parsed && parsed.amount && parsed.description && parsed.categoryId) {
                return parsed;
            }
            return null;
        } catch (e) {
            console.error("AI Receipt Error", e);
            return null;
        }
    }
}

// Export singleton instance
export const aiService = new AIService();
