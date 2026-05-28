export const PLATFORM_COLORS: Record<string, string> = {
  youtube:   '#FF0000',
  facebook:  '#1877F2',
  instagram: '#E1306C',
  tiktok:    '#69C9D0',
  other:     '#888888',
}

export function platformColor(platform: string | undefined): string {
  return PLATFORM_COLORS[platform ?? 'other'] ?? PLATFORM_COLORS.other
}
