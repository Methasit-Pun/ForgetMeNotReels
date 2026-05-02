<template>
  <div class="sk-card" :style="{ '--i': index }">
    <div class="sk-thumbnail">
      <div class="sk-shimmer" />
      <div class="sk-badge-circle" />
    </div>
    <div class="sk-body">
      <div class="sk-line sk-title-a" />
      <div class="sk-line sk-title-b" />
      <div class="sk-line sk-text-a" />
      <div class="sk-line sk-text-b" />
      <div class="sk-line sk-text-c" />
      <div class="sk-line sk-date" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ index: number }>()
</script>

<style scoped>
/* Base card — matches .clip-card dimensions */
.sk-card {
  background: #1a1a1a;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #222;
  /* stagger: earlier cards start sooner & run slightly faster */
  --delay: calc(var(--i) * 0.07s);
  --dur:   calc(1.4s - var(--i) * 0.04s);
}

/* Shimmer keyframe — left to right */
@keyframes shimmer {
  0%   { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

/* Reusable shimmer overlay */
.sk-shimmer,
.sk-line::after,
.sk-badge-circle::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.06) 50%,
    transparent 100%
  );
  animation: shimmer var(--dur, 1.4s) var(--delay, 0s) infinite;
}

/* Thumbnail block — 16:9, matches .thumbnail img */
.sk-thumbnail {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #252525;
  overflow: hidden;
}
.sk-shimmer {
  position: absolute;
  inset: 0;
}

/* Platform badge circle — matches .thumbnail-badge bottom-left */
.sk-badge-circle {
  position: absolute;
  bottom: 8px;
  left: 8px;
  width: 28px;
  height: 18px;
  border-radius: 4px;
  background: #2e2e2e;
  overflow: hidden;
}
.sk-badge-circle::after { content: ''; }

/* Card body */
.sk-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

/* Lines — all shimmer via ::after */
.sk-line {
  position: relative;
  border-radius: 4px;
  background: #252525;
  overflow: hidden;
  height: 12px;
}
.sk-line::after { content: ''; }

/* Widths that mirror actual content lengths */
.sk-title-a { width: 85%; height: 14px; }
.sk-title-b { width: 55%; height: 14px; }
.sk-text-a  { width: 100%; margin-top: 2px; }
.sk-text-b  { width: 90%; }
.sk-text-c  { width: 70%; }
.sk-date    { width: 28%; height: 10px; margin-top: 4px; background: #202020; }
</style>
