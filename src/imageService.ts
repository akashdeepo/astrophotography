// Astro's default compression turns dark, starry skies blocky, so every image gets a higher default quality.
import sharp from 'astro/assets/services/sharp';

const service: typeof sharp = {
  ...sharp,
  transform: (input, options, config) => sharp.transform(input, { ...options, quality: options.quality ?? 93 }, config),
};

export default service;
