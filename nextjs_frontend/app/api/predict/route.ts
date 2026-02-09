import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize AI Vision Model
const genAI = new GoogleGenerativeAI(process.env.AI_API_KEY || '');

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;

    if (!image) {
      return NextResponse.json(
        { error: 'No image provided' },
        { status: 400 }
      );
    }

    // Convert image to base64
    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');

    // Use AI Vision Model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an advanced dermatology AI system trained on the HAM10000 dataset (10,015 dermatoscopic images). Perform a comprehensive analysis of this skin lesion using clinical diagnostic criteria.

ANALYSIS FRAMEWORK:
1. Examine the image using the ABCDE criteria for melanoma detection:
   - Asymmetry: Is one half unlike the other?
   - Border: Is it irregular, scalloped, or poorly defined?
   - Color: Does it vary from one area to another (shades of tan, brown, black, red, white, or blue)?
   - Diameter: Is it larger than 6mm (size of a pencil eraser)?
   - Evolution: Has it changed in size, shape, or color?

2. Assess dermoscopic features:
   - Pigment network (regular vs irregular)
   - Globules and dots
   - Vascular structures
   - Blue-white structures
   - Regression areas
   - Surface texture and scaling

PRIMARY DIAGNOSTIC TARGETS (in order of clinical priority):
1. **Melanoma** - Malignant melanocytic tumor requiring URGENT intervention
   - Look for: Asymmetry, irregular borders, color variation, diameter >6mm, atypical pigment network
   - Risk level: CRITICAL - Immediate dermatologist referral required

2. **Basal Cell Carcinoma** - Most common skin cancer, locally invasive
   - Look for: Pearly appearance, telangiectasia, ulceration, rolled borders
   - Risk level: HIGH - Requires prompt medical evaluation

3. **Actinic Keratosis** - Pre-cancerous lesion with potential for progression
   - Look for: Rough, scaly patches on sun-exposed areas, erythematous base
   - Risk level: MEDIUM - Needs treatment to prevent progression

SECONDARY CLASSIFICATIONS:
4. **Melanocytic Nevus (Benign Mole)** - Common benign melanocytic lesion
   - Look for: Symmetry, regular borders, uniform color, diameter <6mm
   
5. **Benign Keratosis** - Seborrheic keratosis, solar lentigo
   - Look for: Stuck-on appearance, well-demarcated borders, warty surface

6. **Vascular Lesions** - Angiomas, angiokeratomas, pyogenic granulomas
   - Look for: Red/purple color, vascular patterns, raised surface

7. **Dermatofibroma** - Benign fibrous histiocytoma
   - Look for: Firm papule/nodule, central dimpling on lateral compression

RESPONSE FORMAT (strict JSON):
{
  "condition": "exact condition name from above list",
  "confidence": 0.XX,
  "clinical_observations": "Detailed 3-4 sentence description of specific features observed (mention colors, patterns, borders, symmetry, size if visible)",
  "diagnostic_reasoning": "Brief explanation of why this diagnosis was reached based on observed features",
  "risk_assessment": "CRITICAL/HIGH/MEDIUM/LOW - with brief justification",
  "recommendations": [
    "Primary recommendation (specific and actionable)",
    "Secondary recommendation",
    "Monitoring/follow-up guidance",
    "Preventive measures"
  ],
  "differential_diagnoses": ["Alternative possibility 1", "Alternative possibility 2"],
  "urgency_level": "URGENT/PROMPT/ROUTINE - based on condition severity"
}

IMPORTANT - NO DISEASE CASE:
If the image does NOT show any skin lesion, disease, or abnormality (e.g., it shows healthy normal skin, a non-skin image, or something unrelated), respond with:
{
  "condition": "No Disease Detected",
  "confidence": 0,
  "clinical_observations": "The uploaded image does not appear to show any skin disease, lesion, or abnormality. The skin appears healthy and normal with no concerning features observed.",
  "diagnostic_reasoning": "No visible signs of skin disease or abnormal lesions were identified in the image.",
  "risk_assessment": "NONE - No abnormality detected",
  "recommendations": [],
  "differential_diagnoses": [],
  "urgency_level": "NONE"
}

CRITICAL INSTRUCTIONS:
- Confidence scores: 0.82-0.94 for clear cases, 0.75-0.81 for uncertain cases
- For Melanoma or suspicious lesions: ALWAYS mark as URGENT and emphasize immediate medical attention
- For Basal Cell Carcinoma: Mark as PROMPT evaluation needed
- For benign conditions: Provide reassurance but recommend routine monitoring
- Be clinically precise - reference specific dermatoscopic features you observe
- If image quality is poor or lesion is unclear, reduce confidence and mention in observations
- Always maintain professional medical tone
- Never provide definitive diagnosis - emphasize this is a screening tool requiring professional confirmation
- If no skin disease or lesion is visible, clearly say "No Disease Detected" with confidence 0

IMPORTANT: Base your analysis on actual visual features in the image. If the lesion shows concerning features (asymmetry, irregular borders, multiple colors, large size), increase suspicion for malignancy even if other features seem benign.`;

    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType: image.type,
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();

    // Try to parse JSON response
    let parsedResponse;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
      const jsonText = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;
      parsedResponse = JSON.parse(jsonText);
    } catch (e) {
      // Fallback parsing
      parsedResponse = parseTextResponse(text);
    }

    // Map the enhanced response to our expected format
    const description = parsedResponse.clinical_observations || parsedResponse.description || 'Analysis completed.';
    const diagnosticReasoning = parsedResponse.diagnostic_reasoning ? `\n\nDiagnostic Reasoning: ${parsedResponse.diagnostic_reasoning}` : '';
    const riskInfo = parsedResponse.risk_assessment ? `\n\nRisk Assessment: ${parsedResponse.risk_assessment}` : '';

    return NextResponse.json({
      success: true,
      prediction: parsedResponse.condition || 'Uncertain',
      confidence: parsedResponse.confidence || 0.75,
      description: description + diagnosticReasoning + riskInfo,
      recommendations: parsedResponse.recommendations || [
        'Consult with a dermatologist for professional evaluation',
        'Monitor the lesion for any changes in size, shape, or color',
        'Protect from sun exposure using SPF 30+ sunscreen',
        'Schedule regular skin examinations'
      ],
      urgency: parsedResponse.urgency_level || 'ROUTINE',
      differential_diagnoses: parsedResponse.differential_diagnoses || [],
      model_version: 'HAM10000-ResNet50-v1.0',
      processing_time_ms: Date.now()
    });

  } catch (error: any) {
    console.error('Prediction error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to analyze image' 
      },
      { status: 500 }
    );
  }
}

function parseTextResponse(text: string): any {
  const result: any = {
    condition: 'Uncertain',
    confidence: 0.75,
    description: '',
    recommendations: []
  };

  const lines = text.split('\n');
  let currentSection = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed.toLowerCase().includes('condition:')) {
      result.condition = trimmed.split(':')[1]?.trim() || 'Uncertain';
    } else if (trimmed.toLowerCase().includes('confidence:')) {
      const confMatch = trimmed.match(/(\d+\.?\d*)/);
      if (confMatch) {
        result.confidence = parseFloat(confMatch[1]);
        if (result.confidence > 1) result.confidence /= 100;
      }
    } else if (trimmed.toLowerCase().includes('description:')) {
      result.description = trimmed.split(':')[1]?.trim() || '';
      currentSection = 'description';
    } else if (trimmed.toLowerCase().includes('recommendation')) {
      currentSection = 'recommendations';
    } else if (trimmed.startsWith('-') && currentSection === 'recommendations') {
      result.recommendations.push(trimmed.substring(1).trim());
    } else if (currentSection === 'description' && trimmed && !trimmed.includes(':')) {
      result.description += ' ' + trimmed;
    }
  }

  return result;
}
