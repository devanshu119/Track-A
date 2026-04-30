/**
 * Knowledge Base Retriever
 * Loads the curated pediatric symptom KB and retrieves relevant entries
 * based on keyword matching and age-group filtering.
 */

const fs = require('fs');
const path = require('path');

let symptomKB = null;
let productsDB = null;

function loadKB() {
  if (!symptomKB) {
    const kbPath = path.join(__dirname, '../../data/symptom_kb.json');
    symptomKB = JSON.parse(fs.readFileSync(kbPath, 'utf-8'));
  }
  return symptomKB;
}

function loadProducts() {
  if (!productsDB) {
    const prodPath = path.join(__dirname, '../../data/products.json');
    productsDB = JSON.parse(fs.readFileSync(prodPath, 'utf-8'));
  }
  return productsDB;
}

/**
 * Convert age in months to a human-readable label
 */
function ageToLabel(months) {
  if (months < 1) return 'newborn';
  if (months < 3) return '0-3 months';
  if (months < 6) return '3-6 months';
  if (months < 12) return '6-12 months';
  if (months < 24) return '1-2 years';
  if (months < 60) return '2-5 years';
  return '5-12 years';
}

/**
 * Check if an age in months falls within a range string like "0-3 months" or "3 months-12 years"
 */
function ageMatchesRange(ageMonths, rangeStr) {
  // Normalize the range string
  const r = rangeStr.toLowerCase().trim();

  // Parse common patterns
  const patterns = [
    { regex: /^(\d+)-(\d+)\s*months?$/, unit: 'months' },
    { regex: /^(\d+)\s*months?-(\d+)\s*years?$/, unitStart: 'months', unitEnd: 'years' },
    { regex: /^(\d+)-(\d+)\s*years?$/, unit: 'years' },
  ];

  for (const p of patterns) {
    const match = r.match(p.regex);
    if (match) {
      let startMonths, endMonths;
      if (p.unit === 'months') {
        startMonths = parseInt(match[1]);
        endMonths = parseInt(match[2]);
      } else if (p.unit === 'years') {
        startMonths = parseInt(match[1]) * 12;
        endMonths = parseInt(match[2]) * 12;
      } else {
        startMonths = parseInt(match[1]);
        endMonths = parseInt(match[2]) * 12;
      }
      return ageMonths >= startMonths && ageMonths <= endMonths;
    }
  }

  // Fallback: always match if we can't parse
  return true;
}

/**
 * Search the KB for symptoms matching the user's description
 * @param {string} text - User's symptom description
 * @param {number} ageMonths - Child's age in months
 * @returns {Array} Matched symptom entries with age-appropriate guidance
 */
function retrieveSymptoms(text, ageMonths) {
  const kb = loadKB();
  const normalizedText = text.toLowerCase();
  const matches = [];

  for (const symptom of kb.symptoms) {
    // Check if any keyword matches the input text
    const keywordMatch = symptom.keywords.some(kw => normalizedText.includes(kw.toLowerCase()));

    if (keywordMatch) {
      // Find the most relevant age group
      const relevantAgeGroups = symptom.age_groups.filter(ag => ageMatchesRange(ageMonths, ag.range));

      // If no specific age group matches, include all (safety first)
      const ageGroups = relevantAgeGroups.length > 0 ? relevantAgeGroups : symptom.age_groups;

      matches.push({
        id: symptom.id,
        names: symptom.names,
        age_groups: ageGroups,
      });
    }
  }

  return matches;
}

/**
 * Get product recommendations based on matched symptom IDs
 * @param {Array<string>} symptomIds - List of matched symptom IDs
 * @param {string} language - 'en' or 'ar'
 * @returns {Array} Relevant products
 */
function getProductRecommendations(symptomIds, language = 'en') {
  const db = loadProducts();
  const recommended = [];

  for (const product of db.products) {
    const isRelevant = product.relevant_symptoms.some(s => symptomIds.includes(s));
    if (isRelevant) {
      recommended.push({
        name: product.name[language] || product.name.en,
        description: product.description[language] || product.description.en,
        category: product.category,
      });
    }
  }

  return recommended.slice(0, 4); // Max 4 recommendations
}

module.exports = { retrieveSymptoms, getProductRecommendations, ageToLabel };
