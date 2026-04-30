/**
 * OpenRouter API Client
 * Handles communication with free LLM models via OpenRouter's unified API.
 * Supports structured JSON output, retry logic, and automatic model fallback
 * when a model is rate-limited.
 */

const { triageJsonSchema } = require('../schemas/triageSchema');

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Free model fallback chain — if one is rate-limited, try the next
// These model IDs are verified against the OpenRouter /api/v1/models endpoint
const FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
  'google/gemma-3-27b-it:free',
  'google/gemma-3-12b-it:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'qwen/qwen3-coder:free',
];


/**
 * Make a single API call to OpenRouter
 * @returns {object|null} Parsed response or null if failed
 */
async function tryModel(model, systemPrompt, userMessage, apiKey) {
  const requestBody = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.3, // Low temperature for medical triage — we want consistency
    max_tokens: 1500,
  };

  // Only add json_schema response_format for models that support it well
  // Some models handle it better when we ask for JSON in the prompt instead
  const supportsJsonSchema = model.includes('llama') || model.includes('deepseek');
  if (supportsJsonSchema) {
    requestBody.response_format = {
      type: 'json_schema',
      json_schema: triageJsonSchema,
    };
  } else {
    requestBody.response_format = { type: 'json_object' };
  }

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://mumzcare.app',
      'X-OpenRouter-Title': 'MumzCare Pediatric Triage',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    const err = new Error(`OpenRouter API error (${response.status}): ${errorBody.substring(0, 200)}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();

  if (!data.choices || !data.choices[0] || !data.choices[0].message) {
    throw new Error('Invalid response structure from OpenRouter');
  }

  const content = data.choices[0].message.content;

  // Parse JSON from the response
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (parseErr) {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[1].trim());
    } else {
      // Try to find JSON object in the response
      const objMatch = content.match(/\{[\s\S]*\}/);
      if (objMatch) {
        parsed = JSON.parse(objMatch[0]);
      } else {
        throw new Error(`Failed to parse LLM response as JSON: ${content.substring(0, 200)}`);
      }
    }
  }

  // Track token usage
  if (data.usage) {
    console.log(`[Token Usage] model=${model} prompt=${data.usage.prompt_tokens} completion=${data.usage.completion_tokens}`);
  }

  return parsed;
}

/**
 * Call the LLM via OpenRouter with structured output and model fallback
 * @param {string} systemPrompt - System prompt with instructions
 * @param {string} userMessage - User's symptom description
 * @param {object} options - Additional options
 * @returns {object} Parsed JSON response from the model
 */
async function callLLM(systemPrompt, userMessage, options = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    throw new Error('OPENROUTER_API_KEY is not set. Get a free key at https://openrouter.ai/keys');
  }

  // Build the model list: user's preferred model first, then fallbacks
  const preferredModel = options.model || process.env.DEFAULT_MODEL || FREE_MODELS[0];
  const modelsToTry = [preferredModel, ...FREE_MODELS.filter(m => m !== preferredModel)];

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      console.log(`[LLM] Trying model: ${model}`);
      const result = await tryModel(model, systemPrompt, userMessage, apiKey);
      console.log(`[LLM] ✅ Success with model: ${model}`);
      return result;
    } catch (err) {
      lastError = err;
      if (err.status === 429) {
        console.warn(`[LLM] ⚠️ ${model} rate-limited, trying next model...`);
        continue; // Try next model immediately
      }
      // For non-rate-limit errors, still try next model but log it
      console.warn(`[LLM] ⚠️ ${model} failed: ${err.message.substring(0, 100)}`);
      // Small delay before trying next model for non-429 errors
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  throw new Error(`All models failed. Last error: ${lastError?.message}`);
}

module.exports = { callLLM };
