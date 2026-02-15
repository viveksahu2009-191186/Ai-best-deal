
import { GoogleGenAI, Type } from "@google/genai";
import { SearchResult, Deal, RetailerTotal } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const findBestDeals = async (query: string, location: string = "Raipur, Chhattisgarh, India"): Promise<SearchResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find the absolute lowest current prices for these items: ${query}. 
      The user is located in ${location}. 
      You MUST search and compare prices across ALL major and niche Indian online retailers including but not limited to:
      - Quick Commerce: Blinkit, Zepto, Bigbasket, Swiggy Instamart.
      - General Marketplace: Amazon India, Flipkart, JioMart.
      - Electronics: Reliance Digital, Croma, Vijay Sales.
      - Hyperlocal: DMart Ready, More Retail.
      
      CRITICAL INSTRUCTIONS:
      1. For each item in the search list, find the price at as many of these stores as possible.
      2. If the user provided multiple items (separated by spaces/commas), calculate which retailer provides the best CUMULATIVE price for the entire "basket".
      3. Return a list of specific deals (individual items) and a summary of retailer totals.
      
      Format your response to include:
      - Individual deals for each item.
      - A breakdown of total cost per retailer for the items found.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A brief summary of the search results and which retailer is best for the whole basket." },
            deals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  itemName: { type: Type.STRING },
                  price: { type: Type.STRING },
                  retailer: { type: Type.STRING },
                  description: { type: Type.STRING },
                  currency: { type: Type.STRING },
                  confidence: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
                },
                required: ["itemName", "price", "retailer"]
              }
            }
          },
          required: ["summary", "deals"]
        }
      },
    });

    const jsonText = response.text.trim();
    let parsedData;
    try {
      parsedData = JSON.parse(jsonText);
    } catch (e) {
      console.error("Failed to parse JSON response:", jsonText);
      throw new Error("The AI returned an invalid format. Please try again.");
    }

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title || "Store Page",
        uri: chunk.web.uri,
      }));

    // Post-process to calculate cumulative totals per retailer
    const deals: Deal[] = (parsedData.deals || []).map((deal: any) => {
      const matchingSource = sources.find(s => 
        s.title.toLowerCase().includes(deal.retailer.toLowerCase()) || 
        s.uri.toLowerCase().includes(deal.retailer.toLowerCase())
      );
      return {
        ...deal,
        link: matchingSource ? matchingSource.uri : sources[0]?.uri || "#"
      };
    });

    const totalsMap = new Map<string, RetailerTotal>();
    deals.forEach(deal => {
      const priceNum = parseFloat(deal.price.replace(/[^0-9.]/g, '')) || 0;
      const current = totalsMap.get(deal.retailer) || {
        retailer: deal.retailer,
        total: 0,
        itemCount: 0,
        currency: deal.currency || 'INR',
        itemsFound: []
      };
      
      current.total += priceNum;
      current.itemCount += 1;
      current.itemsFound.push(deal.itemName);
      totalsMap.set(deal.retailer, current);
    });

    const retailerTotals = Array.from(totalsMap.values()).sort((a, b) => {
      // Sort by most items found first, then by lowest price
      if (b.itemCount !== a.itemCount) return b.itemCount - a.itemCount;
      return a.total - b.total;
    });

    return {
      query,
      deals,
      sources,
      summary: parsedData.summary || `Analysis complete for ${location}.`,
      retailerTotals
    };
  } catch (error: any) {
    console.error("Deal Search Error:", error);
    throw new Error(error.message || "Failed to find localized deals. Check your connection.");
  }
};
