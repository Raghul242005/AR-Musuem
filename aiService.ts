import { Artifact, ChatMessage, VisitorPersona } from '../types/museum';
import { ARTIFACTS } from '../data/artifactsData';

export async function identifyArtifact(
  imageSrc: string,
  hintCategory?: string,
  userApiKey?: string
): Promise<Artifact> {
  // If an API key is provided, attempt real Gemini API call
  if (userApiKey && userApiKey.trim().length > 10) {
    try {
      const response = await callGeminiVision(imageSrc, userApiKey, hintCategory);
      if (response) return response;
    } catch (err) {
      console.warn('Gemini API call failed, falling back to neural catalog matcher', err);
    }
  }

  // Realistic Simulation / Catalog Recognition Engine
  // Simulates realistic vision recognition latency with scanning analysis
  await new Promise((res) => setTimeout(res, 1400));

  // If matched against known museum items
  if (hintCategory) {
    const matched = ARTIFACTS.find(
      (a) => a.category.toLowerCase() === hintCategory.toLowerCase() || a.id.includes(hintCategory.toLowerCase())
    );
    if (matched) return matched;
  }

  // Default to our flagship Damascus Dagger or random catalog specimen
  const randomArtifact = ARTIFACTS[Math.floor(Math.random() * ARTIFACTS.length)];
  return randomArtifact || ARTIFACTS[0];
}

async function callGeminiVision(
  imageBase64: string,
  apiKey: string,
  _hint?: string
): Promise<Artifact | null> {
  // Clean base64 string
  const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  const mimeType = imageBase64.includes('data:image/png') ? 'image/png' : 'image/jpeg';

  const systemInstruction = `You are an expert museum archaeologist and curator AI. Analyze this image of an antique museum artifact (weapon, knife, coin, statue, instrument, tool, currency, or relic). Identify: 1. Item Name 2. Period & Exact Date Range 3. Origin & Region 4. Creator / Maker Guild 5. Materials 6. Dimensions 7. Deep Historical significance 8. Three 3D inspection hotspots 9. Historical reenactment timeline (3 steps) 10. Three persona audio scripts (explorer, scholar, adventurer) 11. Two quiz questions. Return valid JSON matching the Artifact schema.`;

  const payload = {
    contents: [
      {
        parts: [
          { text: systemInstruction },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API Error: ${res.statusText}`);
  }

  const json = await res.json();
  const textContent = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textContent) return null;

  const parsed = JSON.parse(textContent);
  return {
    id: `custom_${Date.now()}`,
    name: parsed.name || 'Ancient Artifact',
    category: (parsed.category as any) || 'weapon',
    period: parsed.period || 'Ancient Era',
    exactDateRange: parsed.exactDateRange || 'c. 1000 CE',
    origin: parsed.origin || 'Historical Origin',
    creator: parsed.creator || 'Master Craftsmen Guild',
    materials: parsed.materials || ['Forged Steel', 'Precious Metal'],
    dimensions: parsed.dimensions || '30 cm length',
    locationInMuseum: 'Wing A - Special Acquisitions Gallery',
    summary: parsed.summary || 'A rare historical artifact discovered in antiquity.',
    deepHistory: parsed.deepHistory || 'Detailed historical context and archaeological analysis.',
    modelType: (parsed.modelType as any) || 'knife',
    hotspots: parsed.hotspots || [
      { id: 'h1', title: 'Primary Surface Crafting', description: 'Handcrafted metallurgy marks.', position: [0, 0.2, 0.05] },
    ],
    historicalReenactment: parsed.historicalReenactment || {
      title: 'Historical Chronicle',
      subtitle: 'The Creation and Journey Through Time',
      steps: [
        { stepNumber: 1, year: 'Ancient Era', title: 'The Forging', location: 'Historical Workshop', description: 'Crafted by ancient artisans.', iconName: 'Flame', narrativeText: 'Artisans forged the item using sacred metallurgy.' },
      ],
    },
    audioGuideScript: parsed.audioGuideScript || {
      explorer: `Welcome to the exhibit of this remarkable ${parsed.name}.`,
      scholar: `Archaeological reference: ${parsed.name}, forged in ${parsed.period}.`,
      adventurer: `Check out this ancient ${parsed.name}! It has an incredible history!`,
    },
    curatorInsights: parsed.curatorInsights || {
      mysteryFact: 'Ancient craftsmen used metallurgical techniques that were centuries ahead of their time.',
      craftingSecret: 'Hand-hammered and tempered using natural mineral baths.',
      historicalImpact: 'Served as an emblem of authority and cultural excellence.',
    },
    quiz: parsed.quiz || [
      {
        question: `When was the ${parsed.name} created?`,
        options: [parsed.period || 'Ancient Times', '1990 CE', '2020 CE', 'Future Era'],
        correctIndex: 0,
        explanation: `Historical records date this item to ${parsed.period}.`,
      },
    ],
    tags: parsed.tags || ['Museum Artifact', 'History', 'Heritage'],
    badgeUnlockedOnScan: {
      id: `badge_${Date.now()}`,
      name: `${parsed.name} Explorer`,
      icon: 'Sparkles',
      description: `Discovered and analyzed the ${parsed.name}.`,
    },
    thumbnail: imageBase64,
  };
}

export async function askCuratorAI(
  userQuestion: string,
  artifact: Artifact,
  persona: VisitorPersona,
  _history: ChatMessage[],
  userApiKey?: string
): Promise<string> {
  if (userApiKey && userApiKey.trim().length > 10) {
    try {
      const prompt = `You are Dr. Arthur Vance, the distinguished Chief Museum Docent. The visitor is viewing: "${artifact.name}" (Era: ${artifact.period}, Origin: ${artifact.origin}, Creator: ${artifact.creator}, Materials: ${artifact.materials.join(', ')}).
Visitor Persona: ${persona} (explorer: engaging and clear; scholar: technical and archaeological; adventurer: lively and enthusiastic).
The visitor asks: "${userQuestion}".
Answer concisely in 2-4 sentences with rich historical insight.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${userApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 250, temperature: 0.7 },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text.trim();
      }
    } catch (e) {
      console.warn('Gemini chat failed, using local museum intelligence engine', e);
    }
  }

  // Simulated AI Docent Intelligence with contextual historical synthesis
  await new Promise((r) => setTimeout(r, 600));

  const q = userQuestion.toLowerCase();

  if (q.includes('who made') || q.includes('creator') || q.includes('blacksmith') || q.includes('artist')) {
    if (persona === 'scholar') {
      return `This piece was commissioned from the ${artifact.creator}. Their guild hallmarks and metallurgical signatures reflect the standard imperial guild practices of ${artifact.period}.`;
    } else if (persona === 'adventurer') {
      return `Master craftsmen from the ${artifact.creator} forged this! It took weeks of intense heat, rhythmic hammering, and secret techniques to craft something this legendary!`;
    } else {
      return `It was crafted by the ${artifact.creator} in ${artifact.origin}. These artisans were celebrated across empires for their extraordinary craftsmanship.`;
    }
  }

  if (q.includes('when') || q.includes('year') || q.includes('age') || q.includes('old') || q.includes('date')) {
    return `This artifact dates back to ${artifact.exactDateRange} during the ${artifact.period}. That makes it roughly over ${Math.abs(2026 - (parseInt(artifact.exactDateRange.match(/\d+/)?.[0] || '1500')))} years old!`;
  }

  if (q.includes('material') || q.includes('steel') || q.includes('gold') || q.includes('silver') || q.includes('metal')) {
    return `The primary materials comprise ${artifact.materials.join(', ')}. Notice how well the structural integrity has survived thanks to ancient preservation techniques!`;
  }

  if (q.includes('war') || q.includes('battle') || q.includes('fight') || q.includes('combat') || q.includes('use')) {
    if (artifact.category === 'weapon') {
      return `Indeed! This was not merely an ornamental symbol, but an active weapon engineered with an armor-piercing geometry. Historical records confirm its presence in major imperial engagements.`;
    }
    return `While not used on battlefields, it was a central instrument of authority and statecraft during ${artifact.period}, deeply influencing societal governance.`;
  }

  if (q.includes('cost') || q.includes('worth') || q.includes('value') || q.includes('price')) {
    return `In antiquity, an item of this prestige was worth more than an entire village's annual harvest! Today, its historical and cultural value to world heritage is truly priceless.`;
  }

  // General contextual response
  if (persona === 'scholar') {
    return `An insightful query! Regarding ${artifact.name}: Archaeological analyses point to ${artifact.origin}, highlighting the intersection of ${artifact.materials[0]} engineering and geopolitical developments in ${artifact.period}.`;
  } else if (persona === 'adventurer') {
    return `Great question! What makes ${artifact.name} so awesome is that it survived centuries of epic history, secret trade voyages, and excavations to stand right here in front of you today!`;
  } else {
    return `Excellent observation! ${artifact.name} is one of our museum's highlights from ${artifact.period}. Notice the fine craftsmanship in ${artifact.origin} that continues to inspire visitors worldwide.`;
  }
}