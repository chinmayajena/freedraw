import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { imageData, prompt } = await request.json();

    if (!imageData) {
      return NextResponse.json({ error: 'No image data provided' }, { status: 400 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 500 });
    }

    // Convert base64 image data to a format OpenAI can use
    const base64Image = imageData.split(',')[1]; // Remove data:image/png;base64, prefix

    // Use only gpt-4o-mini (cheapest vision model) - single API call to minimize costs
    // Use 'low' detail to reduce image processing costs (saves ~50% on image tokens)
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Cheapest vision-capable model
      messages: [
        {
          role: 'system',
          content: `You are an expert at recognizing hand-drawn sketches and doodles. 
          The user was asked to draw: "${prompt}".
          
          Your task: Determine if this drawing matches or attempts to draw a "${prompt}".
          
          Be VERY GENEROUS with recognition:
          - If the drawing clearly attempts to represent a ${prompt}, recognize it (even if simple/rough)
          - Simple, incomplete, or rough drawings should still be recognized if they show key features
          - Focus on the main concept, not perfection
          - A drawing doesn't need to be detailed to be recognized
          
          Respond with a JSON object:
          {
            "recognized": boolean (true if it matches/attempts to draw a ${prompt}),
            "confidence": number (0-100, be generous - use 60+ if it's clearly trying to be a ${prompt}),
            "alternatives": array of strings (other things it might be, max 2),
            "reasoning": string (brief explanation)
          }`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Does this drawing represent or attempt to draw a "${prompt}"? Be generous - if it's clearly trying to be a ${prompt}, recognize it even if it's simple or rough.`,
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${base64Image}`,
                detail: 'low', // Use 'low' to reduce costs (saves ~50% on image tokens)
              },
            },
          ],
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 150, // Reduced to save costs
    });

    const content = response.choices[0]?.message?.content || '{}';
    let result: any;
    
    try {
      result = JSON.parse(content);
      
      // Ensure all required fields exist and be generous with recognition
      if (typeof result.recognized !== 'boolean') {
        result.recognized = result.confidence >= 60;
      }
      if (typeof result.confidence !== 'number') {
        result.confidence = result.recognized ? 70 : 40;
      }
      // Be generous - if confidence is decent, recognize it
      if (!result.recognized && result.confidence >= 60) {
        result.recognized = true;
      }
      if (!Array.isArray(result.alternatives)) {
        result.alternatives = [];
      }
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      // Fallback parsing
      result = {
        recognized: content.toLowerCase().includes('yes') || 
                  content.toLowerCase().includes('match') || 
                  content.toLowerCase().includes('recognized') ||
                  content.toLowerCase().includes(prompt.toLowerCase()),
        confidence: 50,
        alternatives: [],
        reasoning: content.substring(0, 100),
      };
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to recognize drawing' },
      { status: 500 }
    );
  }
}

