// Maps a canonical concept tag to trigger words/phrases found in lesson text.
// Triggers use word-prefix matching (e.g. "invest" matches "investment", "investor").
const tagKeywords: Record<string, string[]> = {
  investment:     ['invest', 'investor', 'funding', 'fundrais', 'capital', 'equity', 'valuation', 'dividend', 'portfolio', 'stake', 'angel', 'seed round', 'series a'],
  startup:        ['startup', 'start-up', 'founder', 'launch', 'mvp', 'bootstrap', 'pivot', 'venture', 'accelerator', 'incubator', 'traction', 'pre-launch'],
  leadership:     ['leader', 'leadership', 'executive', 'vision', 'inspire', 'mentor', 'coach', 'delegate', 'authority', 'decision-making', 'ceo', 'cto', 'director'],
  marketing:      ['marketing', 'brand', 'campaign', 'audience', 'funnel', 'seo', 'advertisement', 'awareness', 'positioning', 'copywriting', 'tofu', 'mofu', 'bofu'],
  sales:          ['sales', 'selling', 'closing', 'prospect', 'pitch', 'negotiat', 'quota', 'pipeline', 'crm', 'upsell', 'commission', 'cold outreach'],
  product:        ['product', 'feature', 'roadmap', 'sprint', 'backlog', 'iteration', 'user story', 'release', 'product-market fit', 'prd'],
  design:         ['design', 'ux', 'usability', 'wireframe', 'mockup', 'prototype', 'layout', 'visual', 'interface', 'aesthetic', 'figma', 'user experience'],
  development:    ['code', 'coding', 'developer', 'programming', 'software', 'backend', 'frontend', 'api', 'refactor', 'debug', 'deploy', 'repository', 'algorithm', 'devops'],
  career:         ['career', 'job', 'resume', 'interview', 'internship', 'promotion', 'professional', 'salary', 'workplace', 'job offer'],
  finance:        ['finance', 'budget', 'revenue', 'expense', 'profit', 'cashflow', 'pricing', 'tax', 'accounting', 'margin', 'burn rate', 'runway'],
  growth:         ['growth', 'scaling', 'expand', 'user acquisition', 'retention', 'churn', 'viral', 'traction', 'kpi', 'north star'],
  strategy:       ['strategy', 'strategic', 'planning', 'objective', 'execution', 'prioritiz', 'competitive', 'moat', 'differentiat'],
  team:           ['teamwork', 'collaboration', 'culture', 'employee', 'synergy', 'onboarding', 'cross-functional', 'alignment', 'communication', 'meeting'],
  customer:       ['customer', 'client', 'persona', 'user feedback', 'satisfaction', 'support', 'loyalty', 'churn', 'customer success', 'nps'],
  technology:     ['technology', 'tech', 'machine learning', 'automation', 'digital', 'innovation', 'platform', 'infrastructure', 'cloud', 'saas'],
  content:        ['content', 'blog', 'newsletter', 'podcast', 'youtube', 'creator', 'engagement', 'storytelling', 'copywriting', 'social media'],
  analytics:      ['analytics', 'metric', 'dashboard', 'a/b test', 'experiment', 'tracking', 'data-driven', 'cohort', 'conversion rate'],
  creativity:     ['creative', 'creativity', 'innovate', 'brainstorm', 'inspiration', 'imagination', 'out-of-the-box'],
  mindset:        ['mindset', 'habit', 'discipline', 'motivation', 'consistency', 'resilience', 'growth mindset', 'mental model', 'stoic'],
  hiring:         ['hiring', 'recruit', 'candidate', 'talent', 'workforce', 'headcount', 'job description', 'offer letter'],
  branding:       ['branding', 'identity', 'reputation', 'positioning', 'logo', 'perception', 'brand voice'],
  productivity:   ['productivity', 'efficiency', 'workflow', 'time management', 'procrastinat', 'systematic', 'routine', 'automat', 'delegat'],
  networking:     ['network', 'linkedin', 'relationship', 'community', 'event', 'partnership', 'referral'],
  management:     ['manager', 'project management', 'process', 'operation', 'resource allocation', 'stakeholder', 'deliverable'],
  data:           ['data science', 'dataset', 'machine learning', 'statistical', 'pipeline', 'etl', 'sql', 'big data'],
  ai:             ['artificial intelligence', 'machine learning', 'llm', 'gpt', 'chatgpt', 'neural network', 'deep learning', 'generative'],
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(w => w.length > 0).length
}

export function extractAutoTags(text: string): string[] {
  if (wordCount(text) <= 50) return []

  const lower = text.toLowerCase()
  const tags: string[] = []

  for (const [tag, triggers] of Object.entries(tagKeywords)) {
    const matched = triggers.some(trigger =>
      trigger.includes(' ')
        ? lower.includes(trigger)
        : new RegExp(`\\b${trigger}`, 'i').test(lower)
    )
    if (matched) tags.push(tag)
  }

  return tags
}

export { wordCount }
